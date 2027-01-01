# {{PROJECT_NAME}} — technology stack

Preset: `{{PRESET_NAME}}` · Database: `{{DATABASE_PROVIDER}}` · Topology: `{{TOPOLOGY}}`

## Context diagram

```mermaid
flowchart TB
  subgraph clients [Clients]
    Web["Web / dashboard"]
    Mob["Mobile Expo"]
    Desk["Desktop Tauri"]
  end

  subgraph backend [Backend]
    API["apps/api Hono"]
    Convex["convex/ functions"]
  end

  subgraph data [Data]
    PG["PostgreSQL"]
    ConvexCloud["Convex deployment"]
  end

  Web --> API
  Mob --> API
  Desk --> Web
  API --> PG
  Web -.->|when convex| Convex
  Mob -.->|when convex| Convex
  Convex --> ConvexCloud
```

> **Edit the diagram:** Remove the `API`/`PG` arm when `DATABASE_PROVIDER=convex`; remove `convex/` when using Postgres split API.

## Stack table

| Layer | Technology | Location in monorepo |
|-------|------------|---------------------|
| Runtime / package manager | Bun | root |
| Monorepo | Turborepo | `turbo.json` |
| Web UI | Vite or Next.js | `apps/dashboard`, `apps/marketing`, … |
| Mobile | Expo + Uniwind | `apps/mobile` |
| Desktop | Tauri | `apps/desktop` |
| Auth | Better Auth via `@repo/auth` | preset + app HTTP mount |
| Theme / tokens | `@repo/theme` | `packages/theme` |
| i18n | `@repo/i18n` | `packages/i18n` |
| Product domain | `@{{PRODUCT_PACKAGE}}` | `packages/{{PRODUCT_PACKAGE}}` |

## Backend (this fork)

{{BACKEND_SHAPE}}

## Deploy & CI (when Postgres + API)

| Concern | Tool | Doc |
|---------|------|-----|
| Containers | Docker Compose `compose/` + `docker/` | [compose/README.md](../../compose/README.md) |
| VPS | Dokploy | [docs/deployment/dokploy-production-setup.md](../../docs/deployment/dokploy-production-setup.md) |
| Branches | `development` → `staging` → `main` | [docs/scaffold/branches-ci-and-environments.md](../../docs/scaffold/branches-ci-and-environments.md) |

## Convex-only note

When `DATABASE_PROVIDER=convex`, skip traditional `apps/api` container phases in [project-implementation-plan.md](./project-implementation-plan.md). Use `npx convex dev` / deploy; clients call Convex generated APIs.

## Related

- [CONTEXT.md](../../CONTEXT.md)
- [domain-driven-architecture/README.md](../../../docs/domain-driven-architecture/README.md)
