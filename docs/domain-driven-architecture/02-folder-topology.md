# 02 — Folder topology

## Definition

The monorepo splits **deployable apps** (`apps/`) from **shared domain packages** (`packages/`). Presets and scaffold CLI decide which folders exist in a given fork.

## Simple analogy

`apps/` are storefronts; `packages/` are the warehouse and rulebook. Multiple storefronts can sell from the same warehouse without duplicating inventory logic.

## Canonical tree (template + RozeBud)

```text
├── apps/
│   ├── api/                # Hono on Bun (postgres/mongodb presets)
│   ├── dashboard/          # Vite authenticated shell (template default)
│   ├── marketing/          # Next.js 15 + Payload CMS v3 (blog, shop)
│   ├── mobile/             # Expo + React Native
│   ├── desktop/            # Tauri + Vite
│   ├── storybook/          # Web UI catalog (@repo/storybook, :6006)
│   ├── storybook-native/   # RN Storybook stub (awaits @repo/ui-mobile)
│   ├── web/                # RozeBud ONLY — Next.js budget-monolith (legacy)
│   ├── cli/                # Commander.js ops
│   ├── mcp/                # MCP server (packages/ai / Mastra tools)
│   ├── docs/               # Fumadocs
│   ├── mail-preview/       # React Email dev previews
│   └── feedback/           # Public roadmap shell
│
└── packages/
    ├── database/           # Prisma client + schema (@repo/database)
    ├── auth/ payments/ theme/ ui/ ui-mobile/
    ├── observability/ logs/ audit/ storage/
    ├── projections/ knowledge-base/ document-extraction/  # golden (optional)
    ├── ai/ mail/ notifications/ i18n/ flags/ state/ utils/
    └── <product>-core/     # scaffolded per product (@example/core in template)
```

## ConMon tree (this repo)

See [20-conmon-reference-layout.md](./20-conmon-reference-layout.md) and [ARCHITECTURE.md](../../ARCHITECTURE.md). Product logic is **`packages/domains/*`**, not `<product>-core`.

```text
apps/web, apps/api, apps/mobile, apps/marketing, apps/storybook, apps/storybook-native
packages/domains/{hierarchy,users,assignments,inspections,ai-analysis}
packages/features/assignments/web, packages/shared
packages/{auth,database,email,ui,ui-mobile,theme}
docs/domain-driven-architecture/, docs/product/, plans/, stitch/, prototype/
```

## Template vs RozeBud vs ConMon

| Path                    | Template                  | RozeBud                     | ConMon (this repo)                        |
| ----------------------- | ------------------------- | --------------------------- | ----------------------------------------- |
| `apps/dashboard`        | Default product shell     | Not used                    | **Not used** — use `apps/web`             |
| `apps/web`              | Not in bare template      | **Next monolith**           | **Vite PWA** + PowerSync                  |
| `apps/api`              | Hono (split postgres)     | —                           | **Express** REST + auth + workers         |
| `apps/storybook`        | Web component catalog     | Present — `@repo/storybook` | Present — `@repo/storybook`               |
| `apps/storybook-native` | RN catalog stub           | Present                     | Present — `@repo/storybook-native`        |
| `apps/marketing`        | Payload marketing         | Planned (MP-0…)             | **Next landing only** (no Payload MVP)    |
| Product logic           | `packages/<product>-core` | RozeBud core package        | **`packages/domains/*`** + `@repo/shared` |
| `packages/database`     | Prisma when `postgres`    | Active                      | Active                                    |

## What is NOT in the repo

| Path               | Policy                                                               |
| ------------------ | -------------------------------------------------------------------- |
| `packages/drizzle` | **Do not add.** Payload owns Drizzle in `apps/marketing/migrations/` |
| `convex/`          | Only when `DATABASE_PROVIDER=convex`                                 |

## Diagram

```mermaid
flowchart LR
  subgraph apps [apps]
    Web[web legacy]
    Dash[dashboard]
    Mkt[marketing]
    SB[storybook]
    Mob[mobile]
  end
  subgraph packages [packages]
    Platform[platform tier]
    Golden[golden tier]
    Product[product-core]
  end
  Web --> Platform
  Dash --> Platform
  Mkt --> Platform
  SB --> Platform
  Mob --> Platform
  Product --> Golden
  Golden --> Platform
```

## Checklist

- [ ] New deployable app declared in preset `enabledApps`
- [ ] Domain logic in `packages/`, not `apps/`
- [ ] Storybook apps depend on `@repo/ui` + `@repo/theme`, not product tables
- [ ] RozeBud `apps/web` documented as legacy in [14-rozebud-divergences.md](./14-rozebud-divergences.md)

## Related

- [03-apps-catalog.md](./03-apps-catalog.md)
- [06-postgres-multi-database.md](./06-postgres-multi-database.md)
- [17-internationalization.md](./17-internationalization.md) — `@repo/i18n`
- [domain-driven-architecture-full.md](../architecture/domain-driven-architecture-full.md) — full tree
