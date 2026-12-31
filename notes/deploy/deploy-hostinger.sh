#!/usr/bin/env bash
#
# Deploy Simply Notes to the Hostinger VPS through the Docker Manager API.
# Mirrors autoIntraday/scripts/deploy_groww_gateway.sh.
#
#   ./deploy/deploy-hostinger.sh
#
# The VPS builds from GitHub, so `notes/` must be committed and pushed first.
# This script refuses to run if the local tree is ahead of the remote, because
# a silent no-op deploy is worse than an error.

set -euo pipefail

VM_ID="${VM_ID:-1387290}"
PROJECT="${PROJECT:-simply-notes}"
VPS_IP="${VPS_IP:-76.13.241.82}"
SITE_URL="${NEXT_PUBLIC_SITE_URL:-https://notes.noobius.in}"
API_URL="${NEXT_PUBLIC_NOTES_API_URL:-https://notes.noobius.in}"
GA_ID="${NEXT_PUBLIC_GA_MEASUREMENT_ID:-}"

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
REPO_ROOT="$(cd "$ROOT/.." && pwd)"
SECRETS_FILE="$ROOT/deploy/.simply-notes-secrets.local"

if [[ -f "$SECRETS_FILE" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "$SECRETS_FILE"
  set +a
fi

# Same VPS Postgres convention as clickdesk / litra (override with env if needed).
SIMPLY_NOTES_DB_PASSWORD="${SIMPLY_NOTES_DB_PASSWORD:-Lehus@12345}"

if [[ -z "${SIMPLY_NOTES_JWT_SECRET:-}" ]]; then
  SIMPLY_NOTES_JWT_SECRET="$(python3 -c "import secrets; print(secrets.token_hex(32))")"
  {
    echo "SIMPLY_NOTES_DB_PASSWORD=$SIMPLY_NOTES_DB_PASSWORD"
    echo "SIMPLY_NOTES_JWT_SECRET=$SIMPLY_NOTES_JWT_SECRET"
  } > "$SECRETS_FILE"
  chmod 600 "$SECRETS_FILE"
  echo "==> Wrote JWT secret to $SECRETS_FILE (DB password uses VPS default)."
fi

: "${SIMPLY_NOTES_JWT_SECRET:?Set SIMPLY_NOTES_JWT_SECRET in $SECRETS_FILE}"
export SIMPLY_NOTES_DB_PASSWORD SIMPLY_NOTES_JWT_SECRET
export SIMPLY_NOTES_DB_LEGACY_PASSWORD="${SIMPLY_NOTES_DB_LEGACY_PASSWORD:-}"

if [[ -z "${HOSTINGER_API_TOKEN:-}" ]]; then
  HOSTINGER_API_TOKEN="$(python3 -c "import json,os; print(json.load(open(os.path.expanduser('~/.cursor/mcp.json')))['mcpServers']['hostinger-api']['env']['HOSTINGER_API_TOKEN'])")"
  export HOSTINGER_API_TOKEN
fi

echo "==> Local checks"
( cd "$ROOT" && npm run lint >/dev/null && npx tsc --noEmit && npm test --silent >/dev/null )
echo "    lint, types and tests pass"

echo "==> Confirming the VPS can actually see this code"
cd "$REPO_ROOT"
if [[ -n "$(git status --porcelain -- notes/ document-generator/deploy/nginx.conf)" ]]; then
  echo "!!  notes/ or nginx.conf has uncommitted changes. The VPS builds from GitHub." >&2
  echo "    Commit and push first." >&2
  exit 1
fi
git fetch --quiet origin main
if [[ -n "$(git log --oneline origin/main..HEAD -- notes/ document-generator/deploy/nginx.conf)" ]]; then
  echo "!!  notes/ or nginx.conf has commits not pushed to origin/main." >&2
  exit 1
fi
echo "    notes/ and nginx are committed and pushed"

echo "==> Deploying project '$PROJECT' to VM $VM_ID"
python3 - "$ROOT" "$VM_ID" "$PROJECT" "$SITE_URL" "$API_URL" "$GA_ID" <<'PY'
import json, os, sys, urllib.request, urllib.error
from pathlib import Path

root, vm_id, project, site_url, api_url, ga_id = sys.argv[1:7]
compose = (Path(root) / "deploy/docker-compose.hostinger.yml").read_text()

lines = [
    f"NEXT_PUBLIC_SITE_URL={site_url}",
    f"NEXT_PUBLIC_NOTES_API_URL={api_url}",
    f"NEXT_PUBLIC_GA_MEASUREMENT_ID={ga_id}",
    f"SIMPLY_NOTES_DB_PASSWORD={os.environ['SIMPLY_NOTES_DB_PASSWORD']}",
    f"SIMPLY_NOTES_JWT_SECRET={os.environ['SIMPLY_NOTES_JWT_SECRET']}",
    "SIMPLY_NOTES_CORS=" + site_url,
]
legacy = os.environ.get("SIMPLY_NOTES_DB_LEGACY_PASSWORD", "").strip()
if legacy:
    lines.append(f"SIMPLY_NOTES_DB_LEGACY_PASSWORD={legacy}")
payload = {
    "project_name": project,
    "content": compose,
    "environment": "\n".join(lines),
}
req = urllib.request.Request(
    f"https://developers.hostinger.com/api/vps/v1/virtual-machines/{vm_id}/docker",
    data=json.dumps(payload).encode(),
    headers={
        "Authorization": f"Bearer {os.environ['HOSTINGER_API_TOKEN']}",
        "Content-Type": "application/json",
        # Hostinger sits behind Cloudflare, which rejects urllib's default UA
        # with a 403 (error 1010) before the request reaches the API.
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
                      "(KHTML, like Gecko) Chrome/126.0 Safari/537.36",
        "Accept": "application/json",
    },
    method="POST",
)
try:
    # A cold Next.js build on a 2-vCPU box takes a few minutes.
    with urllib.request.urlopen(req, timeout=900) as resp:
        print("   ", resp.status, resp.read().decode()[:400])
except urllib.error.HTTPError as e:
    print("   HTTP", e.code, e.read().decode()[:600], file=sys.stderr)
    raise SystemExit(1)
PY

echo
echo "==> Ensuring docforge (nginx/TLS) is up"
TOKEN="${HOSTINGER_API_TOKEN}" python3 - "$VM_ID" <<'PY' || true
import json, os, sys, urllib.request
vm_id = sys.argv[1]
req = urllib.request.Request(
    f"https://developers.hostinger.com/api/vps/v1/virtual-machines/{vm_id}/docker/docforge/start",
    data=json.dumps({"project_name": "docforge"}).encode(),
    headers={
        "Authorization": f"Bearer {os.environ['HOSTINGER_API_TOKEN']}",
        "Content-Type": "application/json",
        "User-Agent": "Mozilla/5.0",
        "Accept": "application/json",
    },
    method="POST",
)
try:
    with urllib.request.urlopen(req, timeout=120) as resp:
        print("    docforge start:", resp.read().decode()[:200])
except Exception as e:
    print("    docforge start skipped:", e)
PY

echo
echo "Deployed simply-notes stack."
echo
echo "Smoke checks:"
echo "  curl -sS -o /dev/null -w '%{http_code}' https://notes.noobius.in/api/actuator/health"
echo "  curl -I https://notes.noobius.in"
