# Product documentation — ConMon

Canonical **whole-product** docs for the ConMon (Condition Monitoring) platform. Portable DDA architecture lives in [domain-driven-architecture/README.md](../domain-driven-architecture/README.md); feature epics in [plans/README.md](../../plans/README.md).

| Document                                                             | Purpose                                                                                          |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| [project-summary.md](./project-summary.md)                           | One-page orientation, monorepo map, links                                                        |
| [project-scope.md](./project-scope.md)                               | MVP scope, non-goals, score scale, reference CSV mapping                                         |
| [project-tech-stack.md](./project-tech-stack.md)                     | Stack table and architecture diagram                                                             |
| [project-user-flows.md](./project-user-flows.md)                     | Role-based happy paths (Artisan, Manager, Admin)                                                 |
| [project-implementation-plan.md](./project-implementation-plan.md)   | **Master executable plan** — numbered tasks, API contracts, web routes, role matrix (Phases 0–7) |
| [system-architecture.md](./system-architecture.md)                   | Full agent-facing blueprint                                                                      |
| [project-codebase-inventory.md](./project-codebase-inventory.md)       | Onboarding map to `docs/codebase/` (where to edit; not API tables)                                 |
| [deployment.md](./deployment.md)                                     | Dokploy, DNS, CI/CD, seed on VPS                                                                 |
| [docs/testing/e2e-test-database.md](../testing/e2e-test-database.md) | E2E isolation (`conmon_test`, port 5434)                                                         |

### Reference files

CSV specification sources in [reference-files/](./reference-files/) — used for seed scripts and analytics targets, **not** runtime imports:

| File                              | Content                                   |
| --------------------------------- | ----------------------------------------- |
| `ConMon Spec.csv`                 | Original role workflow and feature list   |
| `Components Condition Legend.csv` | Score definitions 1–6                     |
| `Floatation Cells Heat Map.csv`   | Sample cells, sections, 14 components     |
| `Email.csv`                       | Breakdown/incident email template         |
| `Example of Analytics.csv`        | Pivot table targets (section × condition) |
| `UI Example.csv`                  | UI reference (placeholder)                |

---

## Adopting DDA into this repo

Use this order so you do not hunt across the monorepo:

| Step | Read / run                                                                                                                              | What you get                                                                                                |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| 1    | [docs/template-kit.md](../template-kit.md)                                                                                              | What `template:install` copies, flags (`--database`, `--apps`, `--copy-blueprint`), after-install checklist |
| 2    | [template-kit/README.md](../../template-kit/README.md)                                                                                  | Example `bun run template:install -- --target …` command line                                               |
| 3    | [domain-driven-architecture/13-scaffold-template-kit.md](../domain-driven-architecture/13-scaffold-template-kit.md)                     | What to copy manually vs installer                                                                          |
| 4    | [domain-driven-architecture/18-template-repository-scaffold.md](../domain-driven-architecture/18-template-repository-scaffold.md)       | Branches, compose/docker, Dokploy                                                                           |
| 5    | [docs/scaffold/template-repository-and-new-monorepo.md](../scaffold/template-repository-and-new-monorepo.md)                            | Full template-repo phases                                                                                   |
| 6    | [docs/manual/01-new-project-workflow.md](../manual/01-new-project-workflow.md)                                                          | Idea → launch                                                                                               |
| 7    | [docs/manual/03-scaffold-commands.md](../manual/03-scaffold-commands.md)                                                                | `template:install`, `sync:ai-docs`, theme, seed                                                             |
| 8    | [domain-driven-architecture/19-product-documentation-and-plans.md](../domain-driven-architecture/19-product-documentation-and-plans.md) | `docs/product/` vs `plans/` vs DDA hub                                                                      |

**Install postgres backend** (from this repo root):

```bash
bun run template:install -- \
  --target . \
  --name "ConMon" \
  --slug asset-conmon-tracker \
  --description "Offline-first flotation plant condition monitoring for mining maintenance." \
  --preset default \
  --topology split \
  --database postgres \
  --apps web,mobile \
  --skip-devops \
  --force
```

Dry-run first: add `--dry-run`.

---

## Quick links for agents

- **Start here:** [system-architecture.md](./system-architecture.md)
- **What to build:** [project-implementation-plan.md](./project-implementation-plan.md) — follow numbered phase tasks; update status icons when done
- **Agent context:** [CONTEXT.md](../../CONTEXT.md)
