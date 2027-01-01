# Decisions — inspection-capture

| Date | Decision | Rationale | Alternatives considered |
|------|----------|-----------|-------------------------|
| 2026-08-19 | Last-write-wins on `DRAFT` via `updatedAt` | Single artisan owns a draft; no merge UI in MVP | CRDT / field-level merge |
| 2026-08-19 | `SUBMITTED` is immutable on the server | Audit trail; managers review completed sheets | Allow artisan edits after submit |
| 2026-08-19 | `artisanId` always equals session user | Prevent spoofing via PowerSync CRUD | Trust client `artisan_id` |
| 2026-08-19 | At most one `DRAFT` per `(artisanId, cellId)`; second create reopens existing | Avoid duplicate in-progress sheets | Many drafts per cell |
| 2026-08-19 | Drafts sync only to owner; managers/admins sync `SUBMITTED` plus their own drafts | Matches role matrix | Admins see all drafts |
| 2026-08-19 | Self-hosted PowerSync `:8080`; Postgres bucket storage DB `powersync`; no Mongo | Already have Postgres + logical WAL | PowerSync Cloud, Mongo storage |
| 2026-08-19 | Express JWT (`GET /api/powersync/token`) + JWKS (`GET /api/powersync/keys`) | Better Auth session stays on API; PowerSync verifies RS256 | HS256 static secret in PowerSync |
| 2026-08-19 | Photos not in sync rules; local blob until MinIO PUT; `storageKey` then uploaded | Large binaries do not belong in SQLite sync | Sync photo bytes via PowerSync |
| 2026-08-19 | Cannot mark `SUBMITTED` until required photos have `storageKey`; stay `DRAFT` while offline | Server would reject submit without keys | Queue SUBMITTED and retry |
| 2026-08-19 | `enqueueSendManagerAlert` is a log stub; no pg-boss | Phase 4 owns workers and site notification settings | Init pg-boss empty worker now |
| 2026-08-19 | `Inspection.embedding` column now, never synced or written in Phase 3 | Avoid a Phase 5 shape migration | Add vector column in Phase 5 |
| 2026-08-19 | PowerSync lives in `apps/web` only | WASM/SQLite must not leak into core or API | Core headless PowerSync hooks |

## Open questions

- None for Phase 3 MVP.
