# E2E test database isolation (Postgres + pgvector)

Operator runbook for **{{PROJECT_NAME}}** (`DATABASE_PROVIDER=postgres`).

## Principle

E2E tests that touch persistence use a **dedicated logical database** on the same Docker pgvector engine as dev — never `{{POSTGRES_DB}}`.

| Database | Purpose |
|----------|---------|
| `{{POSTGRES_DB}}` | Local dev (`bun dev`, manual QA) |
| `{{POSTGRES_TEST_DB}}` | Playwright global setup, golden-module E2E (e.g. KB sources) |

Object storage (MinIO) may be shared; admin lists read Postgres, so test rows stay out of dev UI when `DATABASE_URL` is isolated.

## Topology note

| Preset | Primary app under test | Env file |
|--------|------------------------|----------|
| Split (`apps/dashboard` + `apps/api`) | `{{PRIMARY_APP}}` | `{{ENV_TEST_REL}}` |
| Budget monolith | `{{PRIMARY_APP}}` | `{{ENV_TEST_REL}}` |

Auth and API mounts differ by topology — see [CONTEXT.md](../../CONTEXT.md). E2E always targets the **authenticated product shell** configured at install time.

## One-time setup

1. `docker compose up -d`
2. Copy `e2e/.env.example` → `{{ENV_TEST_REL}}`
3. Set `DATABASE_URL=postgresql://postgres:postgres@localhost:5433/{{POSTGRES_TEST_DB}}`
4. Copy `BETTER_AUTH_SECRET` from your dev env file
5. Align `SEED_*` with `TEST_USER_*` (global-setup seeds via `{{SEED_USERS_SCRIPT}}`)
6. Run:

```bash
bun run e2e:db:setup
```

## Commands

| Command | Description |
|---------|-------------|
| `bun run e2e:db:setup` | Create `{{POSTGRES_TEST_DB}}`, pgvector, migrate, seed |
| `bun run e2e:db:reset` | Drop and reprovision test DB |
| `bun run --cwd e2e test` | Playwright suite |

## Playwright contract

1. `e2e/lib/load-test-env.ts` loads `{{ENV_TEST_REL}}` only
2. `global-setup` provisions DB, runs `{{DATABASE_PACKAGE_PATH}}` migrations, seeds users
3. `playwright.config.ts` passes `DATABASE_URL` into `webServer.env` for `{{DEV_COMMAND}}`
4. Default: **do not** reuse an existing dev server (`E2E_REUSE_DEV_SERVER=1` only when that server already uses the test DB)

## `@repo/knowledge-base` (optional golden module)

KB E2E uploads create `kb_documents` / `kb_url_sources`. Unit tests mock `KnowledgeBaseRepository`; E2E does not. Use test DB isolation — see [packages/knowledge-base/README.md](../../packages/knowledge-base/README.md) § Testing.

## Convex forks

When `DATABASE_PROVIDER=convex`, this runbook does not apply. Use a separate Convex test deployment and document critical journeys in product `CONTEXT.md`.

## Related

- [docs/architecture/dda-blueprint.md](../../docs/architecture/dda-blueprint.md) — § E2E database isolation
- [e2e/README.md](../../e2e/README.md) — helpers and layout
