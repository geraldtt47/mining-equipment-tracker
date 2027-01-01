# ConMon — project summary

> **Purpose:** One-page orientation for humans and agents. Full blueprint: [system-architecture.md](./system-architecture.md). Phased delivery: [project-implementation-plan.md](./project-implementation-plan.md).

## What this product is

**ConMon** (Condition Monitoring) is an offline-first PWA for mining flotation plant inspections. Inspection companies use it to capture component condition scores (1–5/NA), damage photos, and breakdown reports; managers review heat maps and analytics; admins configure sites, users, and AI features.

## Monorepo at a glance

| Field               | Value                                         |
| ------------------- | --------------------------------------------- |
| **Product name**    | ConMon                                        |
| **Production URL**  | `https://app.mydomain.com`             |
| **Development URL** | `https://staging-app.mydomain.com`         |
| **Email from**      | `noreply@mydomain.com`             |
| **Repo**            | Asset Conmon Tracker (`asset-conmon-tracker`) |
| **Preset**          | `default`                                     |
| **Topology**        | `split`                                       |
| **Database**        | `postgres` (PostgreSQL 16 + pgvector)         |
| **Product package** | `@repo/domain-*` + `@repo/shared`             |

### Enabled apps

| App                | Path                    | MVP status           |
| ------------------ | ----------------------- | -------------------- |
| Web PWA            | `apps/web`              | **MVP v1**           |
| API                | `apps/api`              | **MVP v1** (Express) |
| Mobile             | `apps/mobile`           | Phase 7+ (Expo)      |
| Storybook (web)    | `apps/storybook`        | Dev tooling          |
| Storybook (native) | `apps/storybook-native` | Dev tooling          |

### Backend shape

- **Express API** in `apps/api` — auth, PowerSync upload handler, REST routes, pg-boss workers
- **Prisma ORM** in `@repo/database` — migrations, seeds, pgvector embeddings
- **PowerSync Service** — offline sync between client SQLite and Postgres
- **Better Auth** with Organizations plugin (single-tenant configuration)
- **No Convex** for this product

### Tenancy model

Single-tenant Better Auth Organization per deployment (inspection company). Hierarchy: **Organization → Site → Section → Flotation Cell → Inspection**.

Three roles: **Admin**, **Manager**, **Artisan**.

## Where to read next

| Need                          | Document                                                                                          |
| ----------------------------- | ------------------------------------------------------------------------------------------------- |
| Full system blueprint         | [system-architecture.md](./system-architecture.md)                                                |
| Agent commands & workspaces   | [AGENTS.md](../../AGENTS.md)                                                                      |
| Preset / env orientation      | [CONTEXT.md](../../CONTEXT.md)                                                                    |
| MVP boundaries                | [project-scope.md](./project-scope.md)                                                            |
| Stack diagram                 | [project-tech-stack.md](./project-tech-stack.md)                                                  |
| Happy-path flows              | [project-user-flows.md](./project-user-flows.md)                                                  |
| Phased checklist (executable) | [project-implementation-plan.md](./project-implementation-plan.md) — tasks, API contracts, routes |
| CSV reference data            | [reference-files/](./reference-files/)                                                            |
| Feature epics                 | [plans/README.md](../../plans/README.md)                                                          |
| DDA architecture              | [domain-driven-architecture/README.md](../domain-driven-architecture/README.md)                   |

## Surfaces

| Surface  | Path                              | Notes                                                    |
| -------- | --------------------------------- | -------------------------------------------------------- |
| Web PWA  | `apps/web`                        | Primary MVP — offline-first tablet UI                    |
| API      | `apps/api`                        | Express + Prisma + Better Auth + pg-boss                 |
| Mobile   | `apps/mobile`                     | Expo; post-MVP, reuses `@repo/domain-*` + `@repo/shared` |
| Database | `@repo/database`                  | Prisma schema, migrations, seed                          |
| Domain   | `@repo/domain-*` + `@repo/shared` | Zod schemas, headless hooks                              |

## Local dev (when backend installed)

```bash
bun run docker:infra:up          # Postgres :5434, Mailpit :8025, MinIO :9000/:9001
cd packages/database && bunx prisma migrate dev
bun run seed
bun dev                       # web + api via Turborepo
```

Port conflicts: increment host port in `compose/docker-compose.local.yml` and match `.env` — see [compose/README.md](../../compose/README.md).

See [system-architecture.md § Docker Compose](./system-architecture.md#docker-compose-local-development) for service URLs.
