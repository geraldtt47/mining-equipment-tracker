# Decisions — site-hierarchy

| Date       | Decision                                                                               | Rationale                                                              | Alternatives considered                     |
| ---------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------- |
| 2026-08-19 | `User.canCreateSites` boolean, not `ManagerPermission`                                 | Matches PATCH `/api/users` contract and Better Auth `additionalFields` | Separate permission table                   |
| 2026-08-19 | Any `MANAGER` may CRUD sections, cells, and component templates                        | Single-tenant MVP; site-create stays gated                             | Extra per-site permission flags             |
| 2026-08-19 | Only Admin may `DELETE` a site and set `canCreateSites`                                | Destructive / privilege-granting                                       | Managers delete own sites                   |
| 2026-08-19 | Manager may patch ARTISAN users to ARTISAN or MANAGER only                             | Matches “Manager: artisans only”                                       | Managers edit Admins                        |
| 2026-08-19 | Prisma lives in `apps/api`; core is Zod + pure helpers                                 | Postgres split topology; web stays presentation-only                   | Prisma in `@repo/domain-*` + `@repo/shared` |
| 2026-08-19 | Default component catalog is **12** names from heat-map CSV headers                    | CSV has 12 named columns; “14” was a spec typo                         | Invent two extra templates                  |
| 2026-08-19 | Cell `imageUrl` optional string; no MinIO in Phase 2                                   | Presign is Phase 3                                                     | Wire MinIO early                            |
| 2026-08-19 | Component reorder uses up/down buttons                                                 | Avoid new drag-and-drop dependency                                     | dnd-kit                                     |
| 2026-08-19 | Assignment uniqueness via `scopeKey`                                                   | Postgres unique indexes treat NULLs as distinct                        | Partial unique indexes only                 |
| 2026-08-19 | Seed one site from heat-map CSV; dedupe `(section, cellNumber)`; empty type → STANDARD | Matches implementation plan 11.x                                       | Import inspection scores (Phase 3)          |

## Open questions

- None for Phase 2.
