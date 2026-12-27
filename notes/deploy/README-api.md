# Simply Notes API (Spring Boot + Liquibase)

The API lives in `notes/backend/`. It uses your **existing PostgreSQL** and creates an isolated schema:

```sql
simply_notes.users
simply_notes.user_workspace   -- JSON workspace per user
```

All schema changes go through **Liquibase** under `src/main/resources/db/changelog/`.

## Enable cloud mode in the web app

Set at build time (Docker / Hostinger):

```bash
NEXT_PUBLIC_NOTES_API_URL=https://notes.noobius.in
```

When this is set:

1. Users see **Register / Sign in** (phone + password).
2. After login, data is **loaded from Postgres** into IndexedDB for speed.
3. Edits sync back every ~20 seconds (and when the tab becomes visible).

When unset, the app stays **local-only** (previous behaviour).

## Run the API on the VPS

1. Create DB credentials that can `CREATE SCHEMA` (or pre-create `simply_notes`).
2. Set env vars (see `backend/README.md`).
3. Build & run (`backend/Dockerfile`) on e.g. `127.0.0.1:8086`.
4. Add an nginx location in docforge:

```nginx
location /api/ {
    proxy_pass http://127.0.0.1:8086/api/;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

5. Redeploy Simply Notes with `NEXT_PUBLIC_NOTES_API_URL` pointing at that path.

## Security

- Set a strong `SIMPLY_NOTES_JWT_SECRET` (32+ chars).
- Use HTTPS only in production (already via nginx).
- Passwords are **BCrypt** hashed; phones normalized to digits (`91` + 10-digit India default).