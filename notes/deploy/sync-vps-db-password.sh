#!/usr/bin/env bash
# Align simply-notes-db role password with SIMPLY_NOTES_DB_PASSWORD (Postgres keeps the
# password from first volume init until ALTER USER is run).
set -euo pipefail

VPS_HOST="${VPS_HOST:-root@76.13.241.82}"
PASSWORD="${SIMPLY_NOTES_DB_PASSWORD:-Lehus@12345}"

sql="ALTER USER simplynotes WITH PASSWORD '${PASSWORD//\'/\'\'}';"
ssh "$VPS_HOST" "docker exec -u postgres simply-notes-db psql -d simplynotes -c \"$sql\""
echo "Updated simplynotes password on VPS."