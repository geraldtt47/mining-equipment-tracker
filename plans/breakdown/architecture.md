# Architecture — breakdown

## Scope

- **Apps touched:** `apps/api`, `apps/web` (cell-detail dialog)
- **Packages:** `@repo/database`, `@repo/domain-*` + `@repo/shared`
- **Out of scope:** email alerts (Phase 4), PowerSync

## Diagram

```mermaid
flowchart LR
  User --> Web[apps/web_form]
  Web --> API[POST_breakdown-reports]
  Web --> Presign[POST_media_presign]
  Presign --> MinIO
  API --> PG[(PostgreSQL)]
```

## DDA boundaries

- Zod in `@repo/domain-*`; Prisma only in `apps/api`.
- Photos use the same MinIO presign path with `purpose: "breakdown"`.

## Related

- [implementation-phases.md](./implementation-phases.md)
