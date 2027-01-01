# 06 — Postgres multi-database

## Definition

On **postgres** presets, one **pgvector-enabled Postgres instance** hosts multiple **logical databases**. Each app/ORM owns its database; extensions and vector tables are **per database**, not shared across DBs.

## Simple analogy

One apartment building (Postgres server), separate locked units (`*_app`, `*_marketing`, `*_test`). Each unit installs its own appliances (extensions, ORM migrations).

## Database map

```mermaid
flowchart LR
  subgraph pg [pgvector Postgres instance]
    AppDB["*_app\nPrisma\nKB embeddings\nMastra product agents"]
    MktDB["*_marketing\nPayload Drizzle\nCMS + shop\nMastra marketing agents\nmarketing vectors"]
    TestDB["*_test\nPrisma E2E"]
  end
```

| Database                                 | ORM / migrations          | Connection env                | pgvector                                          | Mastra                                                                    |
| ---------------------------------------- | ------------------------- | ----------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------- |
| `*_app` (e.g. `rozebud_app`)             | Prisma (`@repo/database`) | `DATABASE_URL`                | Yes — `kb_embeddings`, product RAG                | Yes — [apps/web/mastra](../apps/web/mastra)                               |
| `*_marketing` (e.g. `rozebud_marketing`) | Payload Drizzle           | `MARKETING_DATABASE_URL`      | **Yes** — agent memory, semantic blog/shop search | **Yes** — e-shop ops, blog draft agents (`apps/marketing/mastra` planned) |
| `*_test` (e.g. `rozebud_test`)           | Prisma (E2E)              | `DATABASE_URL` in `.env.test` | Yes — E2E KB tests                                | Optional                                                                  |

### ConMon (single app database)

ConMon does **not** use a separate `*_marketing` Payload database today. One Postgres instance serves:

| Database                | ORM    | Connection      | Notes                                            |
| ----------------------- | ------ | --------------- | ------------------------------------------------ |
| `conmon` (local/docker) | Prisma | `DATABASE_URL`  | App data, pgvector, Mastra storage in `apps/api` |
| `conmon_test`           | Prisma | E2E `.env.test` | Playwright (`bun run e2e:db:setup`)              |

`apps/marketing` is landing-only (no Payload CMS in this checkout). See [20-conmon-reference-layout.md](./20-conmon-reference-layout.md).

## Rules

1. **`CREATE EXTENSION vector` per database** that needs vectors — extensions do not propagate across logical DBs.
2. **No shared vector tables** across databases — separate Mastra/PgVector config per app (`OTEL_SERVICE_NAME`, separate `MARKETING_DATABASE_URL`).
3. **No `packages/drizzle`** — Payload migrations live in `apps/marketing/migrations/`; Prisma in `packages/database`.
4. **Two migrate commands** — never cross-ORM on the same tables:
   - `bun run db:migrate` — Prisma only
   - `payload migrate` — from `apps/marketing` only
5. **Product KB vectors** stay in `*_app`; **marketing vectors** stay in `*_marketing`.
6. **Better Auth** on Prisma (`@repo/auth` → `@repo/database`). Payload `users` = CMS editors only.

## Provisioning (Dokploy / local Docker)

```sql
-- On the Postgres instance (as superuser)
CREATE DATABASE rozebud_app;
CREATE DATABASE rozebud_marketing;
CREATE DATABASE rozebud_test;

-- Per database that needs vectors:
\c rozebud_app
CREATE EXTENSION IF NOT EXISTS vector;

\c rozebud_marketing
CREATE EXTENSION IF NOT EXISTS vector;

\c rozebud_test
CREATE EXTENSION IF NOT EXISTS vector;
```

## Environment examples

```bash
# apps/web/.env
DATABASE_URL=postgresql://user:pass@host:5432/rozebud_app

# apps/marketing/.env
MARKETING_DATABASE_URL=postgresql://user:pass@host:5432/rozebud_marketing

# apps/web/.env.test (E2E)
DATABASE_URL=postgresql://user:pass@host:5433/rozebud_test
```

## Mastra per app

Portable agent/tool code lives in **`packages/ai`**, **`packages/<product>-core`**, and golden packages. Each **runtime** is a thin `apps/<shell>/mastra/` (or `apps/api/mastra` on split topology) bound to **one** `DATABASE_URL` or `MARKETING_DATABASE_URL`. See [04-packages-ai-and-rag.md](./04-packages-ai-and-rag.md).

| App                          | Mastra location                | Vector store                     |
| ---------------------------- | ------------------------------ | -------------------------------- |
| Product (`apps/web`)         | `apps/web/mastra`              | `DATABASE_URL` / `kb_embeddings` |
| Marketing (`apps/marketing`) | `apps/marketing/mastra` (MP-8) | `MARKETING_DATABASE_URL`         |

Configure separate Langfuse projects or `OTEL_SERVICE_NAME` to distinguish AI telemetry.

## RozeBud today vs template

| Aspect           | Today           | Target                                                               |
| ---------------- | --------------- | -------------------------------------------------------------------- |
| App DB + Prisma  | Active          | Unchanged                                                            |
| Marketing DB     | Not provisioned | MP-0 with pgvector                                                   |
| Marketing Mastra | Not built       | MP-8 (documented stub)                                               |
| E2E test DB      | `rozebud_test`  | [docs/testing/e2e-test-database.md](../testing/e2e-test-database.md) |

## Checklist

- [ ] pgvector enabled on every DB that runs RAG or Mastra memory
- [ ] Never point Prisma at Payload tables
- [ ] Never run Payload `push` against `*_app`
- [ ] Backup policies per logical database on Dokploy

## Related

- [plans/marketing-payload/](../../plans/marketing-payload/)
- [docs/testing/e2e-test-database.md](../testing/e2e-test-database.md)
- [14-rozebud-divergences.md](./14-rozebud-divergences.md)
