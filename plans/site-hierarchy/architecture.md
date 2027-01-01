# Architecture — site-hierarchy

## Scope

- **Apps touched:** `apps/api` (REST), `apps/web` (admin UI)
- **Packages:** `@repo/database` (Prisma models), `@repo/domain-*` + `@repo/shared` (Zod, RBAC helpers, headless HTTP hooks), `@repo/auth` (`canCreateSites` additional field)
- **Out of scope:** PowerSync, MinIO, inspections, heat map

## Diagram

```mermaid
flowchart LR
  Admin[Admin_or_Manager] --> Web[apps/web]
  Web --> Headless[core_headless]
  Headless --> API[apps/api_routes]
  API --> Prisma["@repo/database"]
  Prisma --> PG[PostgreSQL]
```

## DDA boundaries

- `apps/web` calls REST via `@repo/domain-*/api (React Query) and @repo/shared/http` only — no Prisma.
- `apps/api` routers parse Zod, enforce RBAC, then Prisma.
- Product DTOs live in `@repo/domain-*` + `@repo/shared`, not a dumpster schema package.

## Related

- [implementation-phases.md](./implementation-phases.md)
