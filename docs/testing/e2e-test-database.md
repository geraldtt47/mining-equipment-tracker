# E2E test database isolation (Postgres + pgvector)

ConMon runbook for Playwright E2E against a dedicated logical database on the same Docker pgvector instance as local dev.

Multi-database policy: [domain-driven-architecture/06-postgres-multi-database.md](../domain-driven-architecture/06-postgres-multi-database.md).

## Principle

End-to-end tests that touch persistence run against a **dedicated logical database** on the same Docker pgvector instance as local dev — never the dev database.

| Database | Purpose |
|----------|---------|
| `conmon_db` (dev) | `bun dev`, manual QA, seeded org + users |
| `conmon_test` (E2E) | Playwright global setup, auth fixtures, inspection/hierarchy E2E |

MinIO may be shared; Postgres rows stay invisible in dev when `DATABASE_URL` points at `conmon_test`.

## Architecture

```mermaid
flowchart LR
  subgraph docker ["pgvector :5434 host → 5432 container"]
    devDB["conmon_db"]
    testDB["conmon_test"]
  end
  devApp["bun dev\napps/web/.env + apps/api"] --> devDB
  e2eApp["Playwright webServer\napps/web/.env.test"] --> testDB
```

Host port **5434** is the ConMon default; on conflicts increment the host port — see [compose/README.md](../../compose/README.md).

## One-time setup

1. `bun run docker:infra:up` (or `docker compose -f compose/docker-compose.yml -f compose/docker-compose.local.yml up -d`)
2. Copy `e2e/.env.example` → `apps/web/.env.test` (gitignored)
3. Set `DATABASE_URL=postgresql://postgres:postgres@localhost:5434/conmon_test`
4. Copy `BETTER_AUTH_SECRET` from root `.env` or `apps/api/.env`
5. Align `SEED_*` emails/passwords with `TEST_USER_*` in `e2e/.env`
6. Run:

```bash
bun run e2e:db:setup
```

## Commands

| Command | Description |
|---------|-------------|
| `bun run e2e:db:setup` | Create DB, enable pgvector, migrate, seed E2E users |
| `bun run e2e:db:reset` | Drop test DB and reprovision |
| `bun run --cwd e2e test` | Full Playwright suite |
| `bun test` | Unit + component tests (root or per workspace) |

## Playwright contract

1. **`loadTestEnv()`** — loads `apps/web/.env.test` (not dev `.env`)
2. **`global-setup`** — `ensureTestDatabase` → migrate → seed via `.env.test`
3. **`webServer`** — Vite on `:5173` with API proxy to Express `:3000`; passes test `DATABASE_URL` to API process
4. **`reuseExistingServer`** — off by default; set `E2E_REUSE_DEV_SERVER=1` only if the server on `:5173` already uses the test DB

Stop any dev server on `:5173` / `:3000` before E2E unless reusing intentionally.

## CI sketch (GitHub Actions)

```yaml
services:
  postgres:
    image: pgvector/pgvector:pg17
    env:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
    ports:
      - 5434:5432
env:
  DATABASE_URL: postgresql://postgres:postgres@localhost:5434/conmon_test
steps:
  - run: bun run e2e:db:setup
  - run: bun test
  - run: bun run --cwd e2e test
    env:
      CI: "1"
```

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Test data in dev tables | Dev server reused; stop it or use test `DATABASE_URL` |
| `BETTER_AUTH_SECRET` missing | Add to `apps/web/.env.test` |
| `migrate deploy` fails on fresh DB | Setup falls back to `prisma db push`; fix migration ordering in `packages/database` |
| pgvector missing | `CREATE EXTENSION vector` on test DB — `e2e:db:setup` runs this |
| Port conflict on 5434 | Increment host port in compose; update `DATABASE_URL` — [compose/README.md](../../compose/README.md) |

## Related

- [e2e/README.md](../../e2e/README.md) — Playwright helpers and test layout (after Phase 0 install)
- [template-kit/e2e/](../../template-kit/e2e/) — installable scaffold
- [project-implementation-plan.md § Automated testing strategy](../product/project-implementation-plan.md)
- DDA blueprint § E2E database isolation
