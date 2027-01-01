# Architecture — inspection-capture

## Scope

- **Apps touched:** `apps/api` (JWT, upload connector, presign), `apps/web` (PowerSync, sheet, PWA)
- **Packages:** `@repo/database` (Prisma), `@repo/domain-*` + `@repo/shared` (Zod, validation, RBAC, HTTP hooks for cells/breakdown)
- **Out of scope:** heat map, email workers, AI embeddings, Playwright CI, mobile SDK

## Diagram

```mermaid
flowchart LR
  Artisan[Artisan] --> Web[apps/web]
  Web --> SQLite[PowerSync_SQLite]
  Web --> Blobs[Local_WebP]
  SQLite --> Upload[POST_powersync_upload]
  Web --> Token[GET_powersync_token]
  Token --> PS[PowerSync_8080]
  PS --> PG[(PostgreSQL)]
  Upload --> PG
  Blobs --> Presign[POST_media_presign]
  Presign --> MinIO[MinIO]
```

## DDA boundaries

- `apps/web` is presentation + PowerSync client. No Prisma.
- `@repo/domain-*` + `@repo/shared` owns Zod, score/photo validation, and HTTP hooks. No `@powersync/web`.
- `apps/api` applies upload batches with Prisma transactions and RBAC.

## Related

- [implementation-phases.md](./implementation-phases.md)
