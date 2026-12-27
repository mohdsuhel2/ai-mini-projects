# Simply Notes API

Spring Boot 3 + PostgreSQL + **Liquibase** (`simply_notes` schema).

## Features

- `POST /api/v1/auth/register` — phone + password (min 8 chars)
- `POST /api/v1/auth/login` — returns JWT
- `GET /api/v1/workspace` — full workspace JSON (todos, notes, travel, …)
- `PUT /api/v1/workspace` — merge by record `id` / `updatedAt`

## Environment

| Variable | Description |
|----------|-------------|
| `SIMPLY_NOTES_JDBC_URL` | e.g. `jdbc:postgresql://host:5432/postgres` |
| `SIMPLY_NOTES_DB_USER` | DB user |
| `SIMPLY_NOTES_DB_PASSWORD` | DB password |
| `SIMPLY_NOTES_JWT_SECRET` | ≥ 32 characters |
| `SIMPLY_NOTES_CORS` | Comma-separated origins |
| `PORT` | Default `8086` |

Liquibase creates schema **`simply_notes`** and tables `users`, `user_workspace`.

## Local run

```bash
cd notes/backend
./mvnw spring-boot:run
```

## Tests

```bash
./mvnw test
```