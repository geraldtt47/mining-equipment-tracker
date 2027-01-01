# Product plans (`plans/`)

**Product-specific phased initiatives** — one folder per epic (marketing site, billing v2, admin overhaul). This is **not** the portable DDA curriculum; link to [domain-driven-architecture/README.md](../../docs/domain-driven-architecture/README.md) for architecture patterns.

## Whole-product docs (start here)

| Document | Purpose |
|----------|---------|
| [docs/product/project-summary.md](../docs/product/project-summary.md) | One-page orientation |
| [docs/product/project-scope.md](../docs/product/project-scope.md) | MVP in/out of scope |
| [docs/product/project-tech-stack.md](../docs/product/project-tech-stack.md) | Stack + mermaid context |
| [docs/product/project-user-flows.md](../docs/product/project-user-flows.md) | Web / mobile / desktop happy paths |
| [docs/product/project-implementation-plan.md](../docs/product/project-implementation-plan.md) | Master phase checklist |

## When to add a `plans/<feature>/` folder

- Multi-phase work that spans apps or packages
- Needs its own architecture notes, env templates, or Dokploy runbooks
- Too large for a single PR; track decisions separately from DDA hub modules

## Folder convention

Copy [\_feature-template](./_feature-template/README.md) and rename:

```
plans/<feature-slug>/
  README.md                 # Goal, status, links
  decisions.md                # ADR-style choices
  architecture.md             # Diagrams, boundaries
  implementation-phases.md  # Ordered phases + exit criteria
  dokploy-env.md              # Optional: deploy secrets template
```

## Active epics

| Epic | Folder | Status |
|------|--------|--------|
| _(none yet)_ | — | — |

## Related

- [domain-driven-architecture/19-product-documentation-and-plans.md](../../docs/domain-driven-architecture/19-product-documentation-and-plans.md)
- [docs/template-kit.md](../docs/template-kit.md)
