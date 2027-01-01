# Decisions — breakdown

| Date | Decision | Rationale | Alternatives considered |
|------|----------|-----------|-------------------------|
| 2026-08-19 | REST-only; no PowerSync table | Product sync sketch excludes breakdowns until offline need is proven | Sync incidents like inspections |
| 2026-08-19 | `photoKeys` is a string array of MinIO keys | Matches presign then PUT; no blob in Postgres | Store photos as related rows |
| 2026-08-19 | Artisan, Manager, and Admin may create | Role matrix | Artisan-only |

## Open questions

- None for Phase 3 MVP.
