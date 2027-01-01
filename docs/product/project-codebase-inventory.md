# Project codebase inventory

The [docs/codebase/](../codebase/README.md) tree is a **curated inventory** of this monorepo: folder roles, configs, entry points, and control-plane files to edit when changing behavior. It complements product docs and architecture blueprints—it does not list every function or duplicate API/route tables from the implementation plan.

## Onboarding read order

1. [project-summary.md](./project-summary.md) — what ConMon is and monorepo map
2. [system-architecture.md](./system-architecture.md) and/or [ARCHITECTURE.md](../../ARCHITECTURE.md) — tiers, stack, runtime
3. [docs/codebase/README.md](../codebase/README.md) — inventory hub and scope legend (L0–L3)
4. Zone inventory for your work area (for example [apps/web/CODEBASE_INVENTORY.md](../codebase/apps/web/CODEBASE_INVENTORY.md) or [apps/api/CODEBASE_INVENTORY.md](../codebase/apps/api/CODEBASE_INVENTORY.md))
5. [project-implementation-plan.md](./project-implementation-plan.md) — numbered tasks and API contracts
6. [docs/agents-reference.md](../agents-reference.md) — extended agent map when needed

## Inventory files

| File | Description |
| ---- | ----------- |
| [CODEBASE_INVENTORY.md](../../CODEBASE_INVENTORY.md) | Repo root stub pointing to the hub |
| [docs/codebase/README.md](../codebase/README.md) | Hub: scope legend, read order, zone index |
| [docs/codebase/root/CODEBASE_INVENTORY.md](../codebase/root/CODEBASE_INVENTORY.md) | Root configs, workspaces, agent/tooling dirs |
| [docs/codebase/apps/README.md](../codebase/apps/README.md) | Compare all six apps |
| [docs/codebase/apps/web/CODEBASE_INVENTORY.md](../codebase/apps/web/CODEBASE_INVENTORY.md) | Vite PWA, routes, PowerSync |
| [docs/codebase/apps/api/CODEBASE_INVENTORY.md](../codebase/apps/api/CODEBASE_INVENTORY.md) | Express, auth, jobs, Mastra |
| [docs/codebase/apps/mobile/CODEBASE_INVENTORY.md](../codebase/apps/mobile/CODEBASE_INVENTORY.md) | Expo Router scaffold |
| [docs/codebase/apps/marketing/CODEBASE_INVENTORY.md](../codebase/apps/marketing/CODEBASE_INVENTORY.md) | Next.js marketing site |
| [docs/codebase/apps/storybook/CODEBASE_INVENTORY.md](../codebase/apps/storybook/CODEBASE_INVENTORY.md) | Web Storybook for `@repo/ui` |
| [docs/codebase/apps/storybook-native/CODEBASE_INVENTORY.md](../codebase/apps/storybook-native/CODEBASE_INVENTORY.md) | Native Storybook for `@repo/ui-mobile` |
| [docs/codebase/packages/README.md](../codebase/packages/README.md) | Platform packages L0 |
| [docs/codebase/packages/domains/CODEBASE_INVENTORY.md](../codebase/packages/domains/CODEBASE_INVENTORY.md) | Five `@repo/domain-*` packages |
| [docs/codebase/packages/features/CODEBASE_INVENTORY.md](../codebase/packages/features/CODEBASE_INVENTORY.md) | Feature widget packages |
| [docs/codebase/compose/CODEBASE_INVENTORY.md](../codebase/compose/CODEBASE_INVENTORY.md) | Docker Compose files |
| [docs/codebase/infra/CODEBASE_INVENTORY.md](../codebase/infra/CODEBASE_INVENTORY.md) | LocalStack CDK, E2E pointer |
| [docs/codebase/tooling/CODEBASE_INVENTORY.md](../codebase/tooling/CODEBASE_INVENTORY.md) | template-kit, eval, scripts, graphify-out |

## Maintenance

When you add workspaces, apps, domain packages, major routers, or move control-plane files, update the owning zone `CODEBASE_INVENTORY.md` and bump its `last verified` date. Rules for agents: [.cursor/rules/codebase-inventory.mdc](../../.cursor/rules/codebase-inventory.mdc).

_last verified: 2026-12-22_