# 00 — Glossary & concept map

## Goal

Quick reference for DDA terms. Read [01-mental-model.md](./01-mental-model.md) next, or return here when another module uses an unfamiliar term.

## Concept map

```mermaid
flowchart TB
  subgraph apps [Apps presentation]
    Dashboard[dashboard / web]
    Marketing[marketing]
    Mobile[mobile]
    Storybook[storybook]
  end
  subgraph packages [Packages domain]
    Platform[Platform tier]
    Golden[Golden tier]
    Product[product-core]
  end
  subgraph infra [Infrastructure]
    Preset[preset file]
    Env[environment secrets]
    Providers[provider switches]
  end
  Preset --> apps
  Preset --> packages
  Env --> Providers
  Platform --> Golden
  Golden --> Product
  apps --> Platform
```

## ConMon (this repo)

ConMon uses **domain packages** and **feature packages** instead of a single `product-core`. See [20-conmon-reference-layout.md](./20-conmon-reference-layout.md) and [ARCHITECTURE.md](../../ARCHITECTURE.md).

| Term                  | ConMon example                                                                                                    |
| --------------------- | ----------------------------------------------------------------------------------------------------------------- |
| **Domain package**    | `@repo/domain-hierarchy`, `@repo/domain-inspections`, … — exports `./schemas`, `./services`, `./api`, `./offline` |
| **Feature package**   | `@repo/feature-web-assignments` (`packages/features/assignments/web`)                                             |
| **Shared cross-cut**  | `@repo/shared` — HTTP, query provider, `local-db` port, shared Zod                                                |
| **Headless (ConMon)** | TanStack Query hooks in `@repo/domain-*/api` (no `@repo/ui` in domains)                                           |

## Core terms

| Term                      | Definition                                                                       | RozeBud example                                                      | ConMon example                                       |
| ------------------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ---------------------------------------------------- |
| **DDA**                   | Domain-Driven Architecture — monorepo pattern: domain packages + thin apps       | Template forks                                                       | This repo — [ARCHITECTURE.md](../../ARCHITECTURE.md) |
| **App (skin)**            | Deployable UI + HTTP glue only; no domain math                                   | `apps/web` mounts auth, composes `@repo/*`                           | `apps/web` (Vite PWA), `apps/api` (Express)          |
| **Headless**              | React hooks + adapters; no markup                                                | `@repo/payments/headless` (target)                                   | `@repo/domain-*/api` + `@repo/shared/http`           |
| **Platform package**      | Tier 1 `@repo/*` every SaaS needs                                                | `@repo/auth`, `@repo/payments`, `@repo/theme`                        | `@repo/auth`, `@repo/database`, `@repo/ui`           |
| **Golden module**         | Tier 2 optional extraction from RozeBud                                          | `@repo/projections`, `@repo/knowledge-base`                          | Not in ConMon MVP                                    |
| **Product core**          | Tier 3 `packages/<name>-core` — template scaffold                                | `@example/core` in template                                          | **Replaced by** `packages/domains/*`                 |
| **Preset**                | `presets/<product>.ts` — topology, DB, billing, `enabledApps`                    | `AUTH_PRESET=rozebud`                                                |
| **Provider switch**       | Env flag picks one backend implementation per axis                               | `STORAGE_PROVIDER`, `LOGS_PROVIDER`, `PAYMENTS_PROVIDER`             |
| **Exclusive switch**      | Only one provider active; switching does not migrate data                        | Storage MinIO → S3 requires bucket copy                              |
| **Parallel stack**        | Multiple backends for different concerns at once                                 | Sentry errors + OTel traces + Langfuse AI                            |
| **`DATABASE_PROVIDER`**   | `convex` \| `postgres` \| `mongodb` \| `budget-monolith`                         | RozeBud: `postgres` (via monolith)                                   |
| **Logical database**      | Separate DB name on same Postgres server                                         | `rozebud_app`, `rozebud_marketing`, `rozebud_test`                   |
| **pgvector**              | Postgres extension for vector similarity                                         | Per-database: `CREATE EXTENSION vector`                              |
| **No `packages/drizzle`** | Payload owns Drizzle in `apps/marketing/migrations/`; Prisma owns product schema | See [06-postgres-multi-database.md](./06-postgres-multi-database.md) |

## Provider switch glossary

| Env                    | Package                | Exclusive? | Values                        |
| ---------------------- | ---------------------- | ---------- | ----------------------------- |
| `STORAGE_PROVIDER`     | `@repo/storage`        | Yes        | `minio`, `aws`                |
| `LOGS_PROVIDER`        | `@repo/logs`           | Yes        | `sentry`, `grafana`           |
| `PAYMENTS_PROVIDER`    | `@repo/payments`       | Yes        | `paystack`, `payfast`, `yoco` |
| `OBSERVABILITY_TRACES` | `@repo/observability`  | Parallel   | `otel`, `off`                 |
| `OBSERVABILITY_AI`     | `@repo/observability`  | Parallel   | `langfuse`, `off`             |
| `VECTOR_PROVIDER`      | `@repo/knowledge-base` | Yes        | `pgvector`, …                 |
| `DATABASE_PROVIDER`    | preset                 | Yes        | `convex`, `postgres`, …       |

## Three-layer configuration

| Layer              | Controls                       | Example                            |
| ------------------ | ------------------------------ | ---------------------------------- |
| **Preset file**    | Which apps and packages exist  | `scaffold:preset --topology split` |
| **Environment**    | Secrets and provider selection | `DATABASE_URL`, `LOGS_PROVIDER`    |
| **Headless flags** | UI visibility only             | Hide org switcher until shipped    |

## Related

- [05-provider-switches.md](./05-provider-switches.md)
- [06-postgres-multi-database.md](./06-postgres-multi-database.md)
- [domain-driven-architecture-full.md](../architecture/domain-driven-architecture-full.md) — full spec
