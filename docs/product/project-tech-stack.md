# ConMon — technology stack

Preset: `default` · Database: `postgres` · Topology: `split`  
Full blueprint: [system-architecture.md](./system-architecture.md)

## Context diagram

```mermaid
flowchart TB
  subgraph clients [Clients]
    Web["Web PWA / tablet"]
    Mob["Mobile Expo Phase 7+"]
  end

  subgraph backend [Backend]
    API["apps/api Express"]
    Worker["pg-boss + Mastra worker"]
  end

  subgraph sync [Sync layer]
    PS["PowerSync Service"]
  end

  subgraph data [Data and storage]
    PG["PostgreSQL + pgvector"]
    MinIO["MinIO"]
  end

  Web -->|REST + upload| API
  Web <-->|WebSocket sync| PS
  PS --> PG
  API --> PG
  Worker --> PG
  API --> MinIO
  Mob -.->|future| API
  Mob -.->|future| PS
```

## Stack table

| Layer                     | Technology                                                          | Location in monorepo                                |
| ------------------------- | ------------------------------------------------------------------- | --------------------------------------------------- |
| Runtime / package manager | Bun                                                                 | root                                                |
| Monorepo                  | Turborepo                                                           | `turbo.json`                                        |
| Web UI                    | React 18 + Vite PWA                                                 | `apps/web`                                          |
| UI components             | Tailwind CSS v4 + shadcn/ui (sidebar-07)                            | `@repo/ui`                                          |
| Offline client DB         | PowerSync Web SDK                                                   | `apps/web`                                          |
| PWA / service worker      | `vite-plugin-pwa` (Workbox)                                         | `apps/web`                                          |
| API                       | **Express**                                                         | `apps/api`                                          |
| ORM                       | Prisma                                                              | `@repo/database`                                    |
| Database                  | PostgreSQL 16 + pgvector                                            | Docker / production                                 |
| Sync service              | PowerSync Service                                                   | Docker `:8080`                                      |
| Auth                      | Better Auth — email/password + **organization** + **admin** plugins | `@repo/auth` → `apps/api`                           |
| Email                     | **React Email** (`@repo/email`) + Nodemailer                        | Preview: `bun run email:dev`                        |
| Email (prod)              | `noreply@mydomain.com` @ `mail.mydomain.com:465`      |                                                     |
| Job queue                 | pg-boss                                                             | `apps/api`                                          |
| AI                        | Mastra                                                              | `apps/api`                                          |
| Object storage            | MinIO                                                               | Docker `:9000`                                      |
| Deploy                    | Dokploy single origin                                               | `app.mydomain.com` / `staging-app.mydomain.com`        |
| Theme                     | Light default; System / Light / Dark toggle                         | `apps/web`                                          |
| Domain logic              | Zod + headless hooks                                                | `@repo/domain-*` + `@repo/shared`                   |
| Client state              | Zustand                                                             | `apps/web`                                          |
| Forms / validation        | React Hook Form + Zod                                               | `apps/web` + core                                   |
| Tables                    | TanStack Table (over PowerSync SQLite)                              | `apps/web`                                          |
| Theme / tokens            | `@repo/theme`                                                       | `packages/theme`                                    |
| Mobile (post-MVP)         | Expo + Uniwind                                                      | `apps/mobile`                                       |
| Testing — unit / API      | `bun:test`                                                          | `apps/api/test/`, `@repo/domain-*` + `@repo/shared` |
| Testing — component       | Vitest + RTL + MSW                                                  | `apps/web/src/**/*.test.tsx`                        |
| Testing — E2E             | Playwright vs `conmon_test`                                         | `e2e/` (Phase 0 scaffold)                           |
| Testing — mobile          | Maestro                                                             | `apps/mobile/maestro/flows/` (Phase 7)              |

## Backend (ConMon)

- **Express API** in `apps/api` — Better Auth mount, PowerSync upload handler, REST routes, presigned MinIO URLs
- **Prisma** in `@repo/database` — schema migrations, seeds, pgvector via raw SQL
- **PowerSync** — logical replication from Postgres; client SQLite sync; upload mutations via Express
- **pg-boss** — background jobs: email alerts, image processing, embedding generation, batch vectorization
- **Mastra** — embedding generation and natural-language analytics agent (RAG + SQL tools)
- **No Convex**, **no Hono** for this product

## Client offline architecture

```mermaid
flowchart LR
  subgraph browser [Browser PWA]
    SW[Service Worker]
    PS[PowerSync SQLite]
    IDB[IndexedDB photo blobs]
  end

  SW -->|cache app shell| UI[React UI]
  UI --> PS
  UI --> IDB
  PS -->|online| Upload[Express upload]
  IDB -->|online| MinIO[MinIO via API]
```

TanStack Table is **presentation-only** — it renders whatever PowerSync SQLite returns; fully offline-capable.

## pgvector + Prisma

Prisma represents vector columns as `Unsupported("vector(1536)")?`. Writes use `$executeRaw`. Embedding columns are **excluded from PowerSync sync rules** (server-side AI only).

## Deploy and CI (when shipping)

| Concern          | Tool                                   | Doc                                                                                                              |
| ---------------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Local infra      | Docker Compose (root)                  | [system-architecture.md](./system-architecture.md)                                                               |
| Containers / VPS | Docker Compose + Dokploy               | [docs/deployment/dokploy-production-setup.md](../../docs/deployment/dokploy-production-setup.md) |
| Branches         | `development` → `staging` → `main`     | [docs/scaffold/branches-ci-and-environments.md](../../docs/scaffold/branches-ci-and-environments.md)             |
| Unit + component | `bun test` (default-on per phase)      | [11-testing-pyramid.md](../domain-driven-architecture/11-testing-pyramid.md)                                     |
| E2E              | Playwright vs `conmon_test` on `:5434` | [e2e-test-database.md](../testing/e2e-test-database.md) · Phase 6 CI gate                                        |

## Related

- [system-architecture.md](./system-architecture.md)
- [CONTEXT.md](../../CONTEXT.md)
- [domain-driven-architecture/README.md](../domain-driven-architecture/README.md)
