# 03 — Scaffold & CLI Command Reference

**How scripts are added and named:** [13-package-json-scripts.md](./13-package-json-scripts.md) (Turbo, root aliases, ESLint + Husky for new projects).

Commands fall into two buckets:

| Bucket | Meaning |
|--------|---------|
| **Implemented in RozeBud** | Run these today |
| **Target / template CLI** | Documented for the public template; scaffold scripts not fully wired yet |

## Root commands (implemented)

| Command | Purpose |
|---------|---------|
| `bun install` | Install all workspace dependencies |
| `bun run dev` | Start web + API (Vite `:5173` + Express `:3000`) |
| `bun run dev:all` | Start every workspace with a `dev` script (Turbo) |
| `bun run web:dev` / `bun run api:dev` | Web or API only |
| `bun run build` | Build all packages and apps |
| `bun run lint` | ESLint across workspace |
| `bun run typecheck` | TypeScript check (`type-check` in some forks) |
| `bun run mobile:dev` | Expo mobile only |
| `bun run theme:build` / `theme:set` | Compile or switch `@repo/theme` |
| `bun run storybook:dev` / `storybook-native:dev` | Storybook catalogs |

**Extended catalog** (web/api split, mail, brand generators, `repair:dev`, mobile aliases, Turbo fallbacks): [13-package-json-scripts.md](./13-package-json-scripts.md#root-scripts-catalog).

Commands that depend on optional workspaces (`api:dev`, `mail:dev`, `brand:icons`, etc.) are documented there with prerequisites — they are not in every fork.

| Command (when present) | Purpose |
|---------|---------|
| `bun run web:dev` | Web app only (`@repo/web` or `web`) |
| `bun run api:dev` / `server:dev` | Standalone API — requires `apps/api` |
| `bun run repair:dev` | Rebuild workspace `node_modules`, kill dev ports, restart `dev` |
| `bun run kill-ports` | Free Vite, API, React Email, marketing, and Storybook ports (`5173`, `3000`, `3001`, `3002`, `6006`). Does not kill Docker PowerSync (`8080`). |
| `bun run brand:assets` | `theme:build` then mobile + web icon generators |
| `bun run template:install` | Install template-kit into another repo |

Full flags, outputs, and “new project vs existing repo”: **[docs/product/README.md](../product/README.md)** and **[docs/template-kit.md](../template-kit.md)**.

```bash
# Example (from RozeBud or template repo root)
bun run template:install -- \
  --target ../my-product \
  --name "My Product" \
  --slug my-product \
  --database postgres \
  --apps dashboard,api,mobile \
  --copy-blueprint

bun run template:install:dry-run -- --target ../my-product --name "My Product" --slug my-product
```

| `bun run sync:ai-docs` | Sync AGENTS.md / Copilot instructions |
| `bun run docs:publish` | Sync product-architecture docs → this monorepo |
| `bun run theme:build` | Compile active `@repo/theme` → `dist/` |
| `bun run theme:set -- <lyra\|vega\|nova\|maia\|mira\|luma\|sera\|rhea>` | Switch active theme preset and compile |
| `bun run db:studio` | Prisma Studio |
| `bun run seed` | Platform seed (users, catalog, …) |

## Storybook (implemented)

Package name: `@repo/storybook` (`apps/storybook`).

```bash
bun run theme:build                           # ensure vars.css exists
bun run --filter=@repo/storybook dev          # http://localhost:6006
bun run --filter=@repo/storybook build        # static export (gitignored)
```

Stories:

- Co-locate under `packages/ui/src/**/*.stories.tsx` (preferred)
- Or add under `apps/storybook/stories/`

Config: `apps/storybook/.storybook/main.cjs` (CJS — required because the monorepo root is `"type": "module"`).

Native Storybook (`apps/storybook-native`) catalogs `@repo/ui-mobile` via Expo — see [09-mobile-app-scaffold.md](./09-mobile-app-scaffold.md).

## Auth presets (implemented)

```bash
# Select preset (wired in @repo/auth createAuthFromPreset)
AUTH_PRESET=rozebud          # default — email/password, domain-payments
AUTH_PRESET=trampit.sa       # org + betterInvite + paystack (needs optional peer)
AUTH_PRESET=trampit.west     # org + betterInvite + stripe (needs optional peer)
```

Register custom presets in `packages/auth/src/presets/index.ts` via `registerAuthPreset()`.

Optional installs when using Track B billing:

```bash
bun add @alexasomba/better-auth-paystack --cwd packages/auth   # trampit.sa
bun add @better-auth/stripe --cwd packages/auth                 # trampit.west
# better-invite when org invitations are required
```

## Audit & observability (scaffolds — usable)

```typescript
import { audit, setAuditStore } from "@repo/audit";

await audit({
  actorId: session.user.id,
  action: "login.success",
  resourceType: "session",
});
```

```typescript
import { initObservability, captureException } from "@repo/observability";

await initObservability(); // no-op unless OBSERVABILITY_TRACES=otel + endpoint
```

```bash
OBSERVABILITY_TRACES=otel
OTEL_SERVICE_NAME=rozebud-web
OTEL_EXPORTER_OTLP_ENDPOINT=https://signoz.your-vps.com:4318
LOGS_PROVIDER=sentry
OBSERVABILITY_AI=langfuse   # keys required — see manual/09
```

## Mobile (Maestro + release)

```bash
bun run mobile:dev
bun run mobile:maestro
maestro test apps/mobile/maestro/flows/smoke.yaml
maestro test apps/mobile/maestro/flows/login.yaml
```

Release signing and Play builds: [14 — Credentials](./14-mobile-credentials-and-signing.md) · [15 — Release builds](./15-mobile-release-builds.md).

```bash
cp apps/mobile/.env.example apps/mobile/.env.local
bun run mobile:keystore:create    # once
bun run mobile:build:aab          # Play Store
bun run mobile:verify:signature
```

Config: `apps/mobile/maestro/config.yaml`. Pipeline index: [plans/mobile/release-pipeline.md](../../plans/mobile/release-pipeline.md).

## Publish architecture docs

From RozeBud root (preferred):

```bash
bun run docs:publish
```

Or from the docs repo:

```bash
cd C:\MonorepoProjects\product-architecture
bun run scripts/publish-to-template.ts --target C:\NextJSProjects\rozebud-ai-coaching-agent-platform
bun run scripts/publish-to-template.ts --target ... --dry-run
```

Template sanitize checklist (public export):

```bash
bun scripts/release/template-sanitize.ts --dry-run
```

---

## Scaffold commands (target — not fully implemented yet)

| Command | Purpose |
|---------|---------|
| `bun run scaffold:preset --name <id> [flags]` | Create `presets/<id>.ts` |
| `bun run scaffold:product --name <id>` | Copy `_scaffold/product-core` → `packages/<id>-core` |
| `bun run generate:component --package ui\|ui-mobile --name <Name>` | Component + story + test |

### scaffold:preset flags (target)

```bash
bun run scaffold:preset \
  --name trampit \
  --topology split \
  --database convex \
  --billing domain-payments \
  --tenancy multi \
  --theme lyra \
  --region za \
  --apps dashboard,marketing,mobile
```

Until the CLI ships, copy presets from `packages/auth/src/presets/` or `template-kit/packages/auth/presets/`.

## Per-app Turbo filters (RozeBud names)

```bash
bun run web:dev
bun run mobile:dev
bun run --filter=@repo/storybook dev
bun run --filter=@repo/theme build
```

Template topology will use `dashboard` / `marketing` / `api` filter names instead of `@repo/web`.

## Database

```bash
bun run db:studio
bun run e2e:db:setup
```

## Chromatic (optional)

```bash
bun run --filter=@repo/storybook build
bunx chromatic --project-token=$CHROMATIC_PROJECT_TOKEN
```

## Docker (local parity)

```bash
docker compose up -d
```

## Turborepo graph

```bash
bun x turbo run build --graph=graph.html
```

## Environment files

| File | Use |
|------|-----|
| `apps/web/.env` | RozeBud web secrets |
| `.env.example` / `apps/web/.env.example` | Committed templates |
| `.env.test` | E2E isolated DB |

Never commit `.env` / `.env.local` or production keys.
