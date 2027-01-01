# 19 — Product documentation and plans

**Definition:** Two complementary layers describe _your product_ vs _portable architecture_.

| Layer                        | Location                                 | Audience                  | Content                                                                                                              |
| ---------------------------- | ---------------------------------------- | ------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| **Product narrative**        | `docs/product/`                          | PM, agents, new engineers | Summary, scope, stack, user flows, **master executable implementation plan** (numbered tasks, API contracts, routes) |
| **Feature epics**            | `plans/<feature>/`                       | Squad owning the epic     | Phased rollout, ADRs, deploy env for one initiative                                                                  |
| **DDA curriculum**           | `docs/domain-driven-architecture/`       | Any fork of the template  | Presets, packages, quality gate — not RozeBud-specific coaching                                                      |
| **ConMon tiers (this repo)** | [ARCHITECTURE.md](../../ARCHITECTURE.md) | Agents, reviewers         | Apps → features → domains → platform; ESLint boundaries                                                              |

## Analogy

- **`docs/product/`** = the product brief and roadmap on one wall.
- **`plans/`** = sticky notes per big bet (marketing CMS, new billing).
- **DDA hub** = the engineering textbook that stays the same when you fork the repo.

## Template defaults (`template:install`)

`bun run template:install` emits:

| Output                                        | Source                                                  |
| --------------------------------------------- | ------------------------------------------------------- |
| `docs/product/project-summary.md`             | `template-kit/docs/product/project-summary.template.md` |
| `docs/product/project-scope.md`               | `project-scope.template.md`                             |
| `docs/product/project-tech-stack.md`          | `project-tech-stack.template.md`                        |
| `docs/product/project-user-flows.md`          | `project-user-flows.template.md`                        |
| `docs/product/project-implementation-plan.md` | `project-implementation-plan.template.md`               |
| `plans/README.md`                             | `template-kit/plans/README.template.md`                 |
| `plans/_feature-template/`                    | `template-kit/plans/feature-template/`                  |

Placeholders (`{{PROJECT_NAME}}`, `{{DATABASE_PROVIDER}}`, `{{BACKEND_SHAPE}}`, …) are filled from install options.

## ConMon layout

**Architecture tiers:** [ARCHITECTURE.md](../../ARCHITECTURE.md) (monorepo rules) · **Hub summary:** [20-conmon-reference-layout.md](./20-conmon-reference-layout.md).

Product docs live under **`docs/product/`**. The [project-implementation-plan.md](../product/project-implementation-plan.md) is the **primary development checklist** — it holds numbered phase tasks, web routes, role visibility, and API contracts. Feature epics in **`plans/`** hold locked ADRs and link back to plan phases (see [plans/README.md](../../plans/README.md)).

## RozeBud layout

Product docs live under **`docs/product/`** (see [product README](../product/README.md)). Root `project-*.md` stubs redirect for bookmarks.

## Checklist for a new fork

- [ ] Fill all five `docs/product/*.md` files before Phase 1 coding
- [ ] Link `CONTEXT.md` and `AGENTS.md` to [project-summary.md](../product/project-summary.md)
- [ ] Add a row to `plans/README.md` for each active epic
- [ ] Do **not** copy RozeBud `plans/marketing-payload/` into template-kit — only the `_feature-template` skeleton ships

## Related modules

- [13-scaffold-template-kit.md](./13-scaffold-template-kit.md) — `template-kit/` contents
- [18-template-repository-scaffold.md](./18-template-repository-scaffold.md) — branches, CI, compose
- [template-kit.md](../template-kit.md) — install CLI
