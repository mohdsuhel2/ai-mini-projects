#!/usr/bin/env bash
# Redeploy docforge so nginx reloads document-generator/deploy/nginx.conf from GitHub.
set -euo pipefail

VM_ID="${VM_ID:-1387290}"
PROJECT="${PROJECT:-docforge}"

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

if [[ -z "${HOSTINGER_API_TOKEN:-}" ]]; then
  HOSTINGER_API_TOKEN="$(python3 -c "import json,os; print(json.load(open(os.path.expanduser('~/.cursor/mcp.json')))['mcpServers']['hostinger-api']['env']['HOSTINGER_API_TOKEN'])")"
  export HOSTINGER_API_TOKEN
fi

echo "==> Redeploying '$PROJECT' (nginx + TLS) on VM $VM_ID"
python3 - "$REPO_ROOT" "$VM_ID" "$PROJECT" <<'PY'
import json, os, sys, urllib.request, urllib.error
from pathlib import Path

repo_root, vm_id, project = sys.argv[1:4]
compose = (Path(repo_root) / "document-generator/deploy/docker-compose.host.yml").read_text()
payload = {
    "project_name": project,
    "content": compose,
    "environment": f"CERT_EMAIL=admin@noobius.in\n",
}
req = urllib.request.Request(
    f"https://developers.hostinger.com/api/vps/v1/virtual-machines/{vm_id}/docker",
    data=json.dumps(payload).encode(),
    headers={
        "Authorization": f"Bearer {os.environ['HOSTINGER_API_TOKEN']}",
        "Content-Type": "application/json",
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
                      "(KHTML, like Gecko) Chrome/126.0 Safari/537.36",
        "Accept": "application/json",
    },
    method="POST",
)
try:
    with urllib.request.urlopen(req, timeout=900) as resp:
        print("   ", resp.status, resp.read().decode()[:400])
except urllib.error.HTTPError as e:
    print("   HTTP", e.code, e.read().decode()[:600], file=sys.stderr)
    raise SystemExit(1)
PY

echo "Docforge redeploy submitted."