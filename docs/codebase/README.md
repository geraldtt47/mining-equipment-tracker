# Codebase inventory — ConMon

**Curated map** of where to look and what to edit in this monorepo. This layer complements product narrative and architecture blueprints—it does **not** replace route tables, API contracts, or tier dependency rules.

**Maintenance:** [.cursor/rules/codebase-inventory.mdc](../../.cursor/rules/codebase-inventory.mdc) · Product bridge: [project-codebase-inventory.md](../product/project-codebase-inventory.md)

---

## Purpose

- Onboard developers and agents on **folder structure**, **entry points**, and **control-plane files**.
- Answer: “I need to change behavior X—which directory and which hub file?”
- Stay bounded: no per-function catalogs, no generated trees, no duplicate of `docs/product/system-architecture.md`.

---

## Scope legend

| Tier | Name | What to document |
| ---- | ---- | ---------------- |
| **L0** | Folder guide | One line per important directory: role, tier/boundary if applicable |
| **L1** | Key files | Configs, app entrypoints, router mounts, package `index.ts`, schema locations |
| **L2** | Core file guide | Selected control-plane files only (see each zone inventory manifest) |
| **L3** | Entry symbols | Public exports, route handlers, job workers—bullets, not line-by-line code |

**Out of scope for inventories:** `node_modules/`, build artifacts (`.next/`, `dist/`, `.turbo/`), generated clients, exhaustive internal helpers.

---

## Recommended read order

1. [docs/product/project-summary.md](../product/project-summary.md) — one-page orientation
2. [docs/product/system-architecture.md](../product/system-architecture.md) or [ARCHITECTURE.md](../../ARCHITECTURE.md) — tiers, stack, product/runtime
3. **This hub** — pick a zone below
4. Zone `CODEBASE_INVENTORY.md` for the area you touch (`apps/web`, `apps/api`, `packages/domains`, …)
5. [docs/product/project-implementation-plan.md](../product/project-implementation-plan.md) — numbered tasks and API/route contracts when implementing features

---

## Zone index

| Zone | Document | Summary |
| ---- | -------- | ------- |
| Repo root configs | [root/CODEBASE_INVENTORY.md](./root/CODEBASE_INVENTORY.md) | Turbo, ESLint, Husky, `.github`, `.cursor` |
| Applications | [apps/README.md](./apps/README.md) | Compare six deployable/catalog apps |
| Web PWA | [apps/web/CODEBASE_INVENTORY.md](./apps/web/CODEBASE_INVENTORY.md) | Vite, React Router, PowerSync |
| API | [apps/api/CODEBASE_INVENTORY.md](./apps/api/CODEBASE_INVENTORY.md) | Express, auth, jobs, Mastra |
| Mobile | [apps/mobile/CODEBASE_INVENTORY.md](./apps/mobile/CODEBASE_INVENTORY.md) | Expo Router scaffold |
| Marketing | [apps/marketing/CODEBASE_INVENTORY.md](./apps/marketing/CODEBASE_INVENTORY.md) | Next.js landing |
| Storybook (web) | [apps/storybook/CODEBASE_INVENTORY.md](./apps/storybook/CODEBASE_INVENTORY.md) | `@repo/ui` catalog |
| Storybook Native | [apps/storybook-native/CODEBASE_INVENTORY.md](./apps/storybook-native/CODEBASE_INVENTORY.md) | `@repo/ui-mobile` catalog |
| Packages (overview) | [packages/README.md](./packages/README.md) | Platform tier L0 + links |
| Domains | [packages/domains/CODEBASE_INVENTORY.md](./packages/domains/CODEBASE_INVENTORY.md) | Five `@repo/domain-*` packages |
| Features | [packages/features/CODEBASE_INVENTORY.md](./packages/features/CODEBASE_INVENTORY.md) | Feature widgets (`web` / `mobile`) |
| Docker Compose | [compose/CODEBASE_INVENTORY.md](./compose/CODEBASE_INVENTORY.md) | Local + prod stack files |
| Infra / E2E | [infra/CODEBASE_INVENTORY.md](./infra/CODEBASE_INVENTORY.md) | LocalStack CDK, Playwright DB pointer |
| Tooling | [tooling/CODEBASE_INVENTORY.md](./tooling/CODEBASE_INVENTORY.md) | `template-kit/`, `eval/`, `scripts/`, `graphify-out/` |

---

## Maintenance contract

Update the **owning zone** `CODEBASE_INVENTORY.md` (and any linked core doc) when:

- A new top-level folder, workspace, app, or `packages/domains/*` package appears
- A major router mount, Compose service, or Core guide file is added, moved, or renamed
- Inventory text references a path that changed structurally

Do **not** require inventory updates for routine files inside already-documented folders unless public API or Core guide entry points change.

Bump `last verified: YYYY-MM-DD` in every inventory file you touch for structural updates.

---

_last verified: 2026-12-22_