# 20 — ConMon reference layout (this repo)

## Definition

**Asset Conmon Tracker** dogfoods the DDA pattern with **split topology**, **Express API**, **domain packages** under `packages/domains/*`, and **no `product-core` shim**. The authoritative tier specification is the repo-root document — keep this module short and link outward.

## Single source of truth

| Document                                                                 | Role                                                              |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| [ARCHITECTURE.md](../../ARCHITECTURE.md)                                 | Tiers, ESLint boundaries, domain inventory, data flow, governance |
| [docs/product/system-architecture.md](../product/system-architecture.md) | Product runtime: PowerSync, roles, deployment, Mastra/pgvector    |
| [CONTEXT.md](../../CONTEXT.md)                                           | Agent orientation (preset, URLs, workspaces)                      |

When package boundaries or exports change, **update `ARCHITECTURE.md` first**, then adjust this module’s tree summary if needed.

## Actual layout (2026-11)

```text
apps/
  web/                 # Vite PWA (primary MVP)
  api/                 # Express — REST, auth mount, pg-boss, Mastra
  mobile/              # Expo (Phase 7+ scaffold)
  marketing/           # Next.js landing (no Payload in ConMon today)
  storybook/           # @repo/ui catalog
  storybook-native/    # @repo/ui-mobile catalog

packages/
  domains/
    hierarchy/ users/ assignments/ inspections/ ai-analysis/   # @repo/domain-*
  features/
    assignments/web/     # @repo/feature-web-assignments (./widgets)
  shared/                # @repo/shared — http, query, local-db port, shared Zod
  auth/ database/ email/ ui/ ui-mobile/ theme/

docs/domain-driven-architecture/   # This hub (template curriculum + ConMon notes)
plans/                             # Feature epic ADRs
stitch/ prototype/                 # Design handoff (repo root)
```

## Deltas vs template default

| Topic         | Template default          | ConMon (this checkout)                                                        |
| ------------- | ------------------------- | ----------------------------------------------------------------------------- |
| Product shell | `apps/dashboard` (Vite)   | **`apps/web`** (Vite PWA + PowerSync)                                         |
| API           | Hono on Bun               | **Express** on Bun                                                            |
| Product logic | `packages/<product>-core` | **`packages/domains/*`** + **`@repo/shared`**                                 |
| UI extraction | —                         | **`packages/features/*/*`** (assignments web first)                           |
| Marketing     | Payload CMS optional      | **Static/marketing Next** only                                                |
| Client data   | Headless hooks from core  | **`@repo/domain-*/api`** + **`@repo/shared/http`**                            |
| Offline       | Varies                    | **PowerSync** in `apps/web`; domain **`./offline`** + `@repo/shared/local-db` |

RozeBud / Next monolith patterns in hub modules **01–03** and [14-rozebud-divergences.md](./14-rozebud-divergences.md) do **not** describe this repository.

## Data flow (one paragraph)

Zod contracts live in `packages/domains/<name>/src/schemas/`. **`apps/api`** validates with those schemas and calls Prisma via `@repo/database`. **`apps/web`** (and future feature widgets) call **`@repo/domain-<name>/api`** TanStack Query hooks, which use **`@repo/shared/http`**. Offline inspection uses PowerSync SQLite in the web app with upload/sync through the API.

## Checklist

- [ ] New domain logic → new or existing `packages/domains/*` export (`schemas`, `services`, `api`, `offline`)
- [ ] New smart UI shared across routes → consider `packages/features/<domain>/web`
- [ ] Do not add `@repo/database` to `apps/web`, `apps/mobile`, or `apps/marketing`
- [ ] After tier changes, update [ARCHITECTURE.md](../../ARCHITECTURE.md)

## Related

- [README.md](./README.md) — hub index
- [07-development-quality-gate.md](./07-development-quality-gate.md) — Husky, Oxlint, `eslint-plugin-boundaries`
- [14-rozebud-divergences.md](./14-rozebud-divergences.md) — optional reference product (different from ConMon)
