# Architecture — `<feature-slug>`

## Scope

- **Apps touched:** _e.g. `apps/marketing`_
- **Packages:** _e.g. `@repo/payments`, `@{{PRODUCT_PACKAGE}}`_
- **Out of scope:** _

## Diagram

```mermaid
flowchart LR
  User --> App
  App --> API
  API --> DB
```

## DDA boundaries

- Apps: presentation only; no direct Prisma/Convex in UI except allowed patterns in [07-development-quality-gate.md](../../../docs/domain-driven-architecture/07-development-quality-gate.md).
- Product tables live in `@{{PRODUCT_PACKAGE}}` / product schema, not random `@repo/*` packages.

## Related

- [implementation-phases.md](./implementation-phases.md)
