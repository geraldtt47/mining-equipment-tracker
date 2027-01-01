# Site hierarchy admin

## Goal

Admin and permitted Managers configure mining sites, sections, flotation cells, component templates, users, and artisan assignments. Hierarchy writes go through REST; PowerSync replicates in Phase 3.

## Status

| Field | Value |
|-------|--------|
| **Phase** | Shipped (code) |
| **Owner** | ConMon |
| **Depends on** | Phase 1 auth shell + API RBAC |

## Documents in this folder

| File | Purpose |
|------|---------|
| [decisions.md](./decisions.md) | Locked schema, RBAC, seed, and image choices |
| [architecture.md](./architecture.md) | Package boundaries and request flow |
| [implementation-phases.md](./implementation-phases.md) | Rollout order |

## Links

- [docs/product/project-implementation-plan.md](../../docs/product/project-implementation-plan.md) — Phase 2
- [docs/product/system-architecture.md](../../docs/product/system-architecture.md)
