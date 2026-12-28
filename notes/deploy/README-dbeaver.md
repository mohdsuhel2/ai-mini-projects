# DBeaver → Simply Notes Postgres (VPS)

DB password matches other VPS apps (clickdesk / litra): **`Lehus@12345`** unless you override `SIMPLY_NOTES_DB_PASSWORD`. JWT stays in `deploy/.simply-notes-secrets.local`.

| Field | Value |
|-------|--------|
| Database | `simplynotes` |
| User | `simplynotes` |
| Schema (tables) | `simply_notes` |

Postgres listens on the VPS at **127.0.0.1:5433** only (not public internet).

## Option A — DBeaver SSH tunnel

1. **SSH** tab: enable tunnel, host `76.13.241.82`, your SSH user + key.
2. **Main** tab: Host `127.0.0.1`, Port `5433`, database/user/password as above.

## Option B — Terminal tunnel, then DBeaver

```bash
ssh -N -L 5433:127.0.0.1:5433 root@76.13.241.82
```

DBeaver: Host `127.0.0.1`, Port `5433` (no SSH tab needed).

## If password still fails

You are likely pointing at a **different** Postgres (e.g. another app on the VPS). The Simply Notes user exists only in container `simply-notes-db`.

On the VPS, reset the password to match `.simply-notes-secrets.local`:

```bash
docker exec -u postgres simply-notes-db psql -d simplynotes -c \
  "ALTER USER simplynotes WITH PASSWORD 'Lehus@12345';"
```

After connect: `SET search_path TO simply_notes;` or expand that schema in the tree.