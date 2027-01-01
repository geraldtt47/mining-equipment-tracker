# E2E tests (ConMon)

Playwright workspace with **Postgres test database isolation**. See [docs/testing/e2e-test-database.md](../docs/testing/e2e-test-database.md).

## Setup

1. `bun run docker:infra:up`
2. Copy `e2e/.env.example` → `apps/web/.env.test`
3. `bun run e2e:db:setup`
4. `bun run --cwd e2e test`

Stop any dev server on `http://localhost:5173` before E2E unless `E2E_REUSE_DEV_SERVER=1`.

## Layout

```
e2e/
├── lib/           load-test-env, ensure-test-database, global setup/teardown
├── scripts/       db:setup, db:reset
├── tests/         product journeys (Phase 6 CI gate)
└── playwright.config.ts
```

Seed users: `apps/api/scripts/seed.ts` (idempotent — Admin, Manager, Artisan).
