# Product plans (`plans/`)

**Product-specific phased initiatives** — one folder per epic. This is **not** the portable DDA curriculum; link to [domain-driven-architecture/README.md](../docs/domain-driven-architecture/README.md) for architecture patterns.

## Whole-product docs (start here)

| Document                                                                                      | Purpose                                                                         |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| [docs/product/project-summary.md](../docs/product/project-summary.md)                         | One-page orientation                                                            |
| [docs/product/project-scope.md](../docs/product/project-scope.md)                             | MVP in/out of scope                                                             |
| [docs/product/project-tech-stack.md](../docs/product/project-tech-stack.md)                   | Stack + mermaid context                                                         |
| [docs/product/project-user-flows.md](../docs/product/project-user-flows.md)                   | Web / mobile happy paths                                                        |
| [docs/product/project-implementation-plan.md](../docs/product/project-implementation-plan.md) | **Master executable plan** — numbered tasks, routes, API contracts, role matrix |

## Documentation hierarchy

| Layer            | Location                                      | Use when                                                          |
| ---------------- | --------------------------------------------- | ----------------------------------------------------------------- |
| **Master plan**  | `docs/product/project-implementation-plan.md` | Day-to-day development — phases, tasks, API contracts, web routes |
| **Architecture** | `docs/product/system-architecture.md`         | Stable blueprint: stack, domain model, sync rules                 |
| **Feature epic** | `plans/<feature-slug>/`                       | Locked decisions, spikes, or post-MVP bets                        |

**Workflow:** When a decision is locked after MVP planning (e.g. export library, PowerSync conflict policy), create `plans/<slug>/` from [\_feature-template](./_feature-template/README.md), record ADRs in `decisions.md`, and add a link from the relevant phase in the master implementation plan.

## When to add a `plans/<feature>/` folder

- Multi-phase work that spans apps or packages
- Needs its own architecture notes, env templates, or Dokploy runbooks
- Too large for a single PR; track decisions separately from the master plan
- A decision is finalized and should not be re-litigated in chat

## Folder convention

Copy [\_feature-template](./_feature-template/README.md) and rename:

```
plans/<feature-slug>/
  README.md                 # Goal, status, links back to master plan phase
  decisions.md                # ADR-style choices
  architecture.md             # Diagrams, boundaries
  implementation-phases.md    # Epic-specific sub-phases (optional)
  dokploy-env.md              # Optional: deploy secrets template
```

## Epic index

| Epic                   | Folder                                                      | Status          | Master plan phase |
| ---------------------- | ----------------------------------------------------------- | --------------- | ----------------- |
| Inspection capture     | [plans/inspection-capture/](./inspection-capture/README.md) | Shipped (code)  | Phase 3           |
| Site hierarchy admin   | [plans/site-hierarchy/](./site-hierarchy/README.md)         | Shipped (code)  | Phase 2           |
| Analytics and heat map | [plans/analytics/](./analytics/README.md)                   | Shipped (code)  | Phase 4           |
| AI analysis            | [plans/ai-analysis/](./ai-analysis/README.md)               | Shipped (code)  | Phase 5           |
| Breakdown reports      | [plans/breakdown/](./breakdown/README.md)                   | Shipped (code)  | Phase 3           |
| Mobile release         | [plans/mobile/](./mobile/README.md)                         | Scaffold exists | Phase 7           |

## Active epics

| Epic                    | Folder                        | Status               |
| ----------------------- | ----------------------------- | -------------------- |
| Mobile release pipeline | [mobile/](./mobile/README.md) | Scaffold + decisions |

## Related

- [domain-driven-architecture/19-product-documentation-and-plans.md](../docs/domain-driven-architecture/19-product-documentation-and-plans.md)
- [docs/template-kit.md](../docs/template-kit.md)
