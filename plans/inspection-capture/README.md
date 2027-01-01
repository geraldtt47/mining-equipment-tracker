# Inspection capture (PowerSync PWA)

## Goal

Offline-first flotation cell inspections: PowerSync SQLite drafts, submit with score/photo rules, MinIO WebP photos, PWA shell, and artisan history/sync.

## Status

| Field | Value |
|-------|--------|
| **Phase** | Shipped (code) |
| **Owner** | ConMon |
| **Depends on** | Phase 2 site hierarchy |

## Documents in this folder

| File | Purpose |
|------|---------|
| [decisions.md](./decisions.md) | Conflict, sync, photo, and auth ADRs |
| [architecture.md](./architecture.md) | Client SQLite vs REST vs MinIO |
| [implementation-phases.md](./implementation-phases.md) | Slices F0–F9 |

## Links

- [docs/product/project-implementation-plan.md](../../docs/product/project-implementation-plan.md) — Phase 3
- [docs/product/system-architecture.md](../../docs/product/system-architecture.md)
- [plans/breakdown/](../breakdown/) — REST incidents (same phase, separate data path)
