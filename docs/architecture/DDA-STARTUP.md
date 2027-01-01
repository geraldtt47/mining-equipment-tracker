# DDA Startup Blueprint

Default architecture for shipping SaaS products fast. **Modular hub:** [domain-driven-architecture/README.md](../domain-driven-architecture/README.md). Full historical spec: [domain-driven-architecture-full.md](./domain-driven-architecture-full.md).

**ConMon checkout:** dependency tiers and domain inventory → [ARCHITECTURE.md](../../ARCHITECTURE.md). This file’s folder tree is the **template default**; ConMon uses `apps/web` + `apps/api` (Express) + `packages/domains/*` — [20-conmon-reference-layout.md](../domain-driven-architecture/20-conmon-reference-layout.md).

## Principles

1. **Apps are skins** — no business logic in `apps/*`
2. **Domain packages** — Zod schemas + `./headless` hooks per feature
3. **Provider switches** — payments, storage, DB, logs via env
4. **Presets** — `presets/<product>.ts` locks topology, billing, tenancy
5. **Three tiers** — see [CAPABILITIES.md](./CAPABILITIES.md)

## Folder topology

> **ConMon:** no `apps/dashboard`; API is **Express**; product logic in `packages/domains/*` — not `<product>-core`. See [ARCHITECTURE.md](../../ARCHITECTURE.md).

```text
apps/
  api/              # Hono on Bun (postgres/mongodb)
  dashboard/        # Vite authenticated shell
  marketing/        # Next.js 15 + Payload CMS (blog + shop)
  mobile/           # Expo + Uniwind
  desktop/          # Tauri + @repo/ui
  storybook/        # Web component catalog
  storybook-native/ # Mobile component catalog
  cli/ mcp/ docs/ mail-preview/ feedback/

packages/
  theme/ ui/ ui-mobile/
  auth/ payments/ database/ prisma/
  api/ state/ utils/ mail/ notifications/ storage/
  observability/ audit/ logs/ ai/ flags/
  projections/ knowledge-base/   # golden modules (optional)
  example-core/                  # template sample
  <product>-core/                # scaffolded per product
```

## Three-tier taxonomy

| Tier           | Purpose              | Examples                            |
| -------------- | -------------------- | ----------------------------------- |
| **1 Platform** | Every SaaS needs     | auth, payments, theme, ui, database |
| **2 Golden**   | Optional extractions | projections, knowledge-base         |
| **3 Product**  | One product's logic  | `@trampit/core`, `@rozebud/core`    |

**Rules**: Product → platform OK. Platform → product forbidden. No cross-product imports.

## Presets

```bash
bun run scaffold:preset --name myapp \
  --topology split \
  --database convex \
  --billing domain-payments \
  --tenancy single \
  --theme lyra
```

| Layer          | Controls                    |
| -------------- | --------------------------- |
| Preset file    | topology, DB, billing, apps |
| Environment    | secrets                     |
| Headless flags | UI visibility only          |

## Billing default (Track A)

`@repo/payments` with `PAYMENTS_PROVIDER=paystack|payfast|yoco`.

Alternate presets: `auth-paystack`, `auth-stripe` — see [manual/04-auth-presets.md](../manual/04-auth-presets.md).

## Auth

Configuration in `@repo/auth` only. Apps mount HTTP.

RozeBud: `emailAndPassword`, single-tenant, `domain-payments`.

Template: preset-driven plugins + tenancy modes.

## Data headless layer

Apps use `@repo/<product>/headless` or `@repo/database/headless` — never `convex/react` or Prisma in apps.

## Design system

- `@repo/theme` — compiles Lyra/Nova/Luma to CSS + mobile JSON
- `@repo/ui` — Shadcn (web + desktop)
- `@repo/ui-mobile` — RN Reusables + Uniwind
- Stitch → packages → Storybook → apps

## Testing pyramid

| Layer              | Tool                  | Weight |
| ------------------ | --------------------- | ------ |
| Unit / integration | bun:test              | ~70%   |
| Component          | Vitest + RTL          | ~20%   |
| Visual             | Storybook + Chromatic | web    |
| Mobile E2E         | Maestro               | flows  |
| Web E2E            | Playwright            | ~10%   |

## Startup tier packages (ship with template)

See [CAPABILITIES.md](./CAPABILITIES.md) Tier 0 and Tier 1.

## New project workflow

[manual/01-new-project-workflow.md](../manual/01-new-project-workflow.md)

## RozeBud reference

RozeBud dogfoods golden packages while keeping Next.js monolith topology. Template default is Vite split + optional apps.

## Related

- [domain-driven-architecture/README.md](../domain-driven-architecture/README.md) — modular DDA hub (preferred for updates)
- [docs/deployment/README.md](../deployment/README.md) — Docker, Dokploy, CI/CD curriculum
- [docs/manual/10-cross-platform-design.md](../manual/10-cross-platform-design.md) — theme, Uniwind, web/desktop/mobile
- [DDA-ENTERPRISE.md](./DDA-ENTERPRISE.md) — opt-in capabilities
- [CAPABILITIES.md](./CAPABILITIES.md) — full registry
- [plans/marketing-payload/](../../plans/marketing-payload/) — Payload CMS marketing app implementation plan
