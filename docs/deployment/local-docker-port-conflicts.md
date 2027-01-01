# Local Docker port conflicts

> ConMon operator guide when `docker compose up` fails with **port is already allocated**.

## Definition

Docker publishes container ports to the host as `HOST:CONTAINER`. On conflict, increment **HOST** only; container-internal ports stay at service defaults.

## Simple analogy

Think of the host port as a **parking bay number** on your machine. The container port is the **room number inside the building** — it does not change when you pick a different bay.

## ConMon defaults

| Service             | Host        | Container |
| ------------------- | ----------- | --------- |
| Postgres            | **5434**    | 5432      |
| Mailpit SMTP / UI   | 1025 / 8025 | same      |
| MinIO API / console | 9000 / 9001 | same      |
| LocalStack (opt-in) | **4566**    | 4566      |

Configured in `compose/docker-compose.local.yml`; host URLs in root `.env.example`. For LocalStack, also set `LOCALSTACK_HOST_PORT` when you remap — see [localstack-and-aws-local-cdk.md](./localstack-and-aws-local-cdk.md).

## Resolution checklist

1. Note failing service and port from the Compose error.
2. Bump host mapping in `compose/docker-compose.local.yml` (`5434:5432` → `5435:5432`).
3. Update root `.env.example` and local `.env` (`DATABASE_URL`, `MINIO_PORT`, etc.).
4. Re-run `bun run docker:infra:up`.
5. Repeat until all services start.

**Do not** change `DATABASE_URL` inside Compose service env — keep `@db:5432` for internal DNS.

## Operator doc

Step-by-step guide with file map: [compose/README.md](../../compose/README.md).

## Multi-project deep dives

- [18 — Local pgvector multi-project](./18-local-pgvector-multi-project.md) — parallel Postgres stacks (`5432`, `5433`, `5434`, …)
- [19 — Local Convex multi-project](./19-local-convex-multi-project.md) — per-project Convex host ports

## Cursor rule

Agents editing compose or env files: [.cursor/rules/docker-local-dev.mdc](../../.cursor/rules/docker-local-dev.mdc).
