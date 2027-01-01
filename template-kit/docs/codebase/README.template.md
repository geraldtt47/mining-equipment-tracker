# Codebase inventory — {{PROJECT_NAME}}

Curated **where-to-edit** maps for this monorepo. Complements [project-summary.md](../product/project-summary.md) and architecture docs — does not replace API/route tables in [project-implementation-plan.md](../product/project-implementation-plan.md).

**Maintenance:** [.cursor/rules/codebase-inventory.mdc](../../.cursor/rules/codebase-inventory.mdc)

## Scope legend

| Tier | Name | What to document |
| ---- | ---- | ---------------- |
| **L0** | Folder guide | Important directories: role, tier/boundary |
| **L1** | Key files | Entrypoints, configs, package exports |
| **L2** | Core file guide | Control-plane files only (manifest per zone) |
| **L3** | Entry symbols | Exports, handlers — bullets, not line-by-line code |

## Read order

1. [project-summary.md](../product/project-summary.md)
2. [ARCHITECTURE.md](../../ARCHITECTURE.md) or product architecture doc
3. **This hub** → zone `CODEBASE_INVENTORY.md`
4. [project-implementation-plan.md](../product/project-implementation-plan.md) for contracts

## Zones

Add zone inventories under `docs/codebase/` as the repo grows (`apps/`, `packages/domains/`, `compose/`, etc.). Start from [apps/CODEBASE_INVENTORY.template.md](./apps/CODEBASE_INVENTORY.template.md) when scaffolding a primary app.

_last verified: {{INSTALL_DATE}}_