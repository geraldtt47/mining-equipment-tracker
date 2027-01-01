# ConMon Monorepo — Architectural Audit

**Repository:** Asset Conmon Tracker (`asset-conmon-tracker`)  
**Product:** ConMon — offline-first flotation plant condition monitoring  
**Topology:** Split (marketing Next.js + Vite PWA + Express API + Expo mobile)  
**Database:** PostgreSQL 16 + pgvector, Prisma 7, PowerSync for offline sync  
**Audit date:** 2026-11-13 (read-only inspection; no files modified)  
**Update (2026-11-14):** `@assetconmontracker/core` was removed; live product logic is in `packages/domains/*` (`@repo/domain-*`) and `packages/shared`. Sections below that still discuss “core” are historical unless noted.

**Link paths:** Markdown file links are relative to the **repository root** (this file lives in `docs/architecture/`).

**Maintained tier spec:** [ARCHITECTURE.md](../../ARCHITECTURE.md) (supersedes informal “core” references in this audit where they conflict).

---

## 1. Bun & Turborepo Configuration

### Runtime and package manager

| Setting                  | Value                                                                  |
| ------------------------ | ---------------------------------------------------------------------- |
| **Bun (pinned)**         | `bun@1.3.11` (`packageManager` in root [`package.json`](package.json)) |
| **Bun (runtime tested)** | 1.3.11                                                                 |
| **Turborepo**            | `^2.9.18` (root devDependency)                                         |
| **TypeScript**           | `~6` (root and most workspaces)                                        |
| **Node engines**         | `>=20` (root; Bun is the primary toolchain)                            |

### Workspaces

Root [`package.json`](package.json) `workspaces`:

```json
["apps/*", "packages/*", "packages/domains/*", "packages/features/*/*", "e2e"]
```

**Post-DDD migration (2026-11):** `@repo/shared`, `packages/domains/*` (`@repo/domain-*`), `packages/features/*/*` (`@repo/feature-*`). `@repo/domain-*` + `@repo/shared` removed — apps import domains + shared directly.

Additional workspace: [`e2e`](e2e/package.json) (`@repo/e2e`) — Playwright E2E, not under `apps/*`.

### Lockfile and Bun config

- **`bun.lock`:** lockfileVersion 1, configVersion 1; catalogs all workspace packages and resolved versions.
- **`bunfig.toml`:** **not present at repo root.** Only [`apps/api/bunfig.toml`](apps/api/bunfig.toml) exists, with `[test] preload = ["./test/setup.ts"]` for API `bun test`.

### Turborepo pipeline ([`turbo.json`](turbo.json))

| Task                             | Behavior                                                                                    |
| -------------------------------- | ------------------------------------------------------------------------------------------- |
| **`build`**                      | `dependsOn`: `^build`, `@repo/theme#build`, `@repo/database#db:generate`; outputs `dist/**` |
| **`db:generate`**                | Prisma generate; outputs `generated/**`                                                     |
| **`@repo/theme#build`**          | Standalone theme compile; outputs `dist/**`                                                 |
| **`dev`**                        | `dependsOn`: `@repo/theme#build`; `cache: false`, `persistent: true`                        |
| **`typecheck`**                  | `dependsOn`: `^typecheck`, `@repo/database#db:generate`                                     |
| **`test`** / **`test:coverage`** | `dependsOn`: `^test` or `^test:coverage`, `@repo/database#db:generate`                      |
| **`lint:eslint`**                | `dependsOn`: `^lint:eslint`; inputs include shared ESLint/Oxlint configs                    |
| **`format` / `format:check`**    | Prettier via Turbo; `format:check` depends on `^format:check`                               |
| **`lint`**                       | Legacy workspace lint alias; `cache: false`                                                 |

**Global pass-through env:** `DATABASE_URL`, `RATE_LIMIT_DISABLED`, `PG_BOSS_DISABLED`.

**Marketing override:** [`apps/marketing/package.json`](apps/marketing/package.json) declares Turbo `outputs` for `.next/**` (not in root `turbo.json` defaults).

### TypeScript setup

- **Root [`tsconfig.json`](tsconfig.json):** Minimal shared baseline — `ES2022`, `ESNext`, `bundler` resolution, `strict: true`.
- **Per-workspace configs:** Each app/package owns `tsconfig*.json` (e.g. web uses `tsconfig.app.json` with path alias `@/*` and deep import `@repo/ui/*` → `../../packages/ui/src/*`).
- **No project references graph** at root; builds use workspace-local `tsc -b` (web) or `tsc --noEmit` (most packages).

### Linting and formatting

| Layer            | Tool                                                              | Scope                                                                              |
| ---------------- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| **Pre-commit**   | Husky → lint-staged → **Oxlint** (`--deny-warnings`) + **Oxfmt**  | Staged `*.{js,ts,tsx,...}` per [`lint-staged.config.js`](lint-staged.config.js)    |
| **Fast CI gate** | `bun run lint:fast` — whole-repo Oxlint                           | [`.oxlintrc.json`](.oxlintrc.json)                                                 |
| **Full lint**    | Turbo `lint:eslint` — ESLint 10 + TypeScript ESLint 8             | [`eslint.config.mjs`](eslint.config.mjs), [`eslint.shared.mjs`](eslint.shared.mjs) |
| **Format check** | Turbo `format:check` + Prettier 3 + `prettier-plugin-tailwindcss` | [`.prettierrc`](.prettierrc)                                                       |
| **Architecture** | Fallow (`fallow architecture`, `fallow guard`)                    | [`fallow.toml`](fallow.toml) / AGENTS task map                                     |

**Notable ESLint boundaries** (in `eslint.shared.mjs`): apps must not import `@repo/database`, `@prisma/client`, `convex/*`; mobile must not import `@repo/ui` (DOM); restricted Prisma raw unsafe methods.

### Key root scripts (orchestration)

- `bun dev` — Turbo `web` + `api`
- `bun run dev:all` — all workspaces with `dev`
- `db:migrate`, `db:generate` — via `packages/database`
- `docker:infra:*` — local Postgres :5434, Mailpit, MinIO, PowerSync :8080
- Quality: `lint:fast`, `lint`, `typecheck`, `test`, `fallow:*`

---

## 2. Directory Tree (3 levels)

Excludes: `node_modules`, `.turbo`, `dist`, `.next`, `coverage`, `generated`.

```
apps/
  api/
    scripts/
    src/
    test/
  marketing/
    app/
    public/
    src/
  mobile/
    app/
    assets/
    components/
    lib/
    maestro/
    scripts/
  storybook/
    .storybook/
    stories/
  storybook-native/
  web/
    public/
    src/
    test/

packages/
  domains/* (see packages/domains)/
    src/
  auth/
    src/
  database/
    prisma/
    src/
  email/
    emails/
    src/
  theme/
    brand/
    scripts/
    src/
  ui/
    src/
  ui-mobile/
    src/
```

---

## 3. Apps Breakdown

### [`apps/api`](apps/api) — `api`

| Attribute             | Detail                                                                                                                                                                        |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Framework**         | **Express 5** on **Bun** (`bun --watch src/index.ts`); optional `tsc` build to `dist/`                                                                                        |
| **Responsibility**    | HTTP API, Better Auth mount, REST routes (sites, hierarchy, inspections, assignments, users, AI/Mastra, media/S3, PowerSync tokens, audit), pg-boss workers, seed/RAG scripts |
| **Workspace imports** | `@repo/domain-*` + `@repo/shared`, `@repo/auth`, `@repo/database`, `@repo/email`                                                                                              |

**Not imported (by design):** `@repo/ui`, `@repo/ui-mobile`, `@repo/theme` (presentation-free server).

---

### [`apps/web`](apps/web) — `web`

| Attribute             | Detail                                                                                                                                                                 |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Framework**         | **Vite 8** + React 19 PWA (`vite-plugin-pwa`); React Router 7                                                                                                          |
| **Responsibility**    | Primary product UI — auth flows, role-based dashboards, site hierarchy, offline inspections (PowerSync), sync UI, analytics/export, admin (users, AI, audit, settings) |
| **Workspace imports** | `@repo/domain-*` + `@repo/shared`, `@repo/ui`                                                                                                                          |

**Heavy runtime deps (not workspace):** `@powersync/web`, `@powersync/react`, `@tanstack/react-query`, `better-auth`, `axios` (declared; **no direct `axios` imports found** in TS sources — HTTP goes through core headless `fetch`).

**DDA compliance:** No `@repo/database` / `@prisma/client` in `apps/web/src` (grep clean).

---

### [`apps/mobile`](apps/mobile) — `@repo/mobile`

| Attribute             | Detail                                                                                                |
| --------------------- | ----------------------------------------------------------------------------------------------------- |
| **Framework**         | **Expo SDK ~57** + **Expo Router 6**; React Native 0.86; dev client (not Expo Go)                     |
| **Responsibility**    | Native shell (Phase 7+); UI primitives via `@repo/ui-mobile`; **no product domain package wired yet** |
| **Workspace imports** | `@repo/theme`, `@repo/ui-mobile`                                                                      |

**Gap:** Does **not** depend on `@repo/domain-*` + `@repo/shared` — schemas/headless hooks not shared with web/API client layer yet. No PowerSync in mobile tree (web-only offline path today).

---

### [`apps/marketing`](apps/marketing) — `@repo/marketing`

| Attribute             | Detail                                                                    |
| --------------------- | ------------------------------------------------------------------------- |
| **Framework**         | **Next.js 15** (App Router), port 3002                                    |
| **Responsibility**    | Public marketing/SEO — landing, pricing, legal; presentation-only (no DB) |
| **Workspace imports** | `@repo/ui`                                                                |

---

### [`apps/storybook`](apps/storybook) — `@repo/storybook`

| Attribute             | Detail                               |
| --------------------- | ------------------------------------ |
| **Framework**         | Storybook 8 + Vite                   |
| **Responsibility**    | Web component catalog for `@repo/ui` |
| **Workspace imports** | `@repo/theme`, `@repo/ui`            |

---

### [`apps/storybook-native`](apps/storybook-native) — `@repo/storybook-native`

| Attribute             | Detail                                         |
| --------------------- | ---------------------------------------------- |
| **Framework**         | Expo (Metro) as Storybook Native host          |
| **Responsibility**    | Native component catalog for `@repo/ui-mobile` |
| **Workspace imports** | `@repo/theme`, `@repo/ui-mobile`               |

---

### Workspace dependency graph (apps → packages)

```mermaid
flowchart LR
  subgraph apps [Apps]
    web[web]
    api[api]
    mobile[mobile]
    marketing[marketing]
    sb[storybook]
    sbn[storybook_native]
  end
  subgraph packages [Packages]
    core["@repo/domain-* + @repo/shared"]
    auth["@repo/auth"]
    db["@repo/database"]
    email["@repo/email"]
    ui["@repo/ui"]
    uim["@repo/ui-mobile"]
    theme["@repo/theme"]
  end
  web --> core
  web --> ui
  api --> core
  api --> auth
  api --> db
  api --> email
  mobile --> uim
  mobile --> theme
  marketing --> ui
  sb --> ui
  sb --> theme
  sbn --> uim
  sbn --> theme
  ui --> theme
  uim --> theme
  auth --> db
  auth --> email
```

---

## 4. Packages Breakdown

### [`packages/domains/* and packages/shared`](packages/domains/* and packages/shared) — `@repo/domain-*` + `@repo/shared`

| Attribute             | Detail                                                                                                                                                                                              |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Responsibility**    | **Product domain:** Zod schemas + inferred DTO types, pure business helpers (RBAC, inspection validation, analytics, AI helpers, sidebar nav), **TanStack Query hooks** + `fetch`-based HTTP client |
| **Key dependencies**  | `zod`, `@tanstack/react-query`; **peer** `react`                                                                                                                                                    |
| **Exports**           | `"."` → `./src/index.ts`; `"./headless"` → `./src/headless/index.ts`                                                                                                                                |
| **Workspace imports** | **None** (leaf product package — good DDA tier)                                                                                                                                                     |

**Scale note:** [`src/headless/hooks.ts`](packages/domains/*/src/api/) ≈ **800 lines** — central mutation/query surface for most REST resources.

---

### [`packages/auth`](packages/auth) — `@repo/auth`

| Attribute             | Detail                                                                                                      |
| --------------------- | ----------------------------------------------------------------------------------------------------------- |
| **Responsibility**    | Better Auth configuration (email/password, organization, admin plugins), server factory, mailer integration |
| **Key dependencies**  | `better-auth`, `nodemailer`, `react` (email-related typings/render paths)                                   |
| **Exports**           | `"."`, `"./server"` → `create-auth.ts`                                                                      |
| **Workspace imports** | `@repo/database`, `@repo/email`                                                                             |

**Chain:** `auth` → `database` + `email` (no cycle back).

---

### [`packages/database`](packages/database) — `@repo/database`

| Attribute             | Detail                                                                                                              |
| --------------------- | ------------------------------------------------------------------------------------------------------------------- |
| **Responsibility**    | Prisma schema/migrations, generated client (`generated/prisma`), singleton `prisma` via `@prisma/adapter-pg` + `pg` |
| **Key dependencies**  | `prisma`, `@prisma/client`, `@prisma/adapter-pg`, `pg`, `dotenv`                                                    |
| **Exports**           | `"."` → `./src/index.ts` (re-exports `prisma`, `PrismaClient`, selected enums/types)                                |
| **Workspace imports** | **None**                                                                                                            |

---

### [`packages/email`](packages/email) — `@repo/email`

| Attribute             | Detail                                                                     |
| --------------------- | -------------------------------------------------------------------------- |
| **Responsibility**    | React Email templates (breakdown, inspection alerts, etc.), render helpers |
| **Key dependencies**  | `@react-email/components`, `@react-email/render`, `react`, `react-dom`     |
| **Exports**           | `"."`, `"./render"`                                                        |
| **Workspace imports** | **None**                                                                   |

---

### [`packages/theme`](packages/theme) — `@repo/theme`

| Attribute             | Detail                                                                                                          |
| --------------------- | --------------------------------------------------------------------------------------------------------------- |
| **Responsibility**    | Design tokens — ShadCN presets, font stacks, compiled CSS/JSON for web + mobile                                 |
| **Key dependencies**  | Fontsource variable packages                                                                                    |
| **Exports**           | `"."`, `./vars.css`, `./tailwind-theme.css`, `./dist/tokens-mobile.json`, etc. (see `package.json` exports map) |
| **Workspace imports** | **None**                                                                                                        |

**Turbo:** Explicit `@repo/theme#build` is a global prerequisite for `build` and `dev`.

---

### [`packages/ui`](packages/ui) — `@repo/ui`

| Attribute             | Detail                                                                                                                                                 |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Responsibility**    | Web/DOM UI — shadcn + **Radix UI** (`radix-ui`), motion/marketing primitives, ~**67** top-level components under `src/components/`                     |
| **Key dependencies**  | `@repo/theme`, `radix-ui`, `cmdk`, `recharts`, `motion`, `gsap`, `lucide-react`, `zod`, `@base-ui/react` (limited; Radix is default per project rules) |
| **Exports**           | `./globals.css`, `./components/*`, `./lib/*`, `./hooks/*`, `./components/motion/*`                                                                     |
| **Workspace imports** | `@repo/theme` only                                                                                                                                     |

---

### [`packages/ui-mobile`](packages/ui-mobile) — `@repo/ui-mobile`

| Attribute             | Detail                                                                                                 |
| --------------------- | ------------------------------------------------------------------------------------------------------ |
| **Responsibility**    | React Native primitives — RNR (`@rn-primitives/*`), Uniwind/Tailwind v4, Expo Google Fonts             |
| **Key dependencies**  | `@repo/theme`, `@rn-primitives/*`, `lucide-react-native`, `class-variance-authority`, `tailwind-merge` |
| **Exports**           | `./global.css`, `./components/*`, `./components/ui/*`, `./lib/*`, `./hooks/*`                          |
| **Workspace imports** | `@repo/theme` only                                                                                     |

---

### Circular / cross-tier dependency assessment

| Relationship                                    | Verdict                                                                                                                                                      |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `auth` → `database` → (stop)                    | **Acyclic** — platform auth correctly sits above DB                                                                                                          |
| `ui` / `ui-mobile` → `theme`                    | **Acyclic** — presentation consumes tokens only                                                                                                              |
| `apps` → `core` → (no platform DB)              | **Acyclic** — DDA “apps presentation-only” upheld for web                                                                                                    |
| `core` peer `react` + TanStack Query            | **Intentional coupling** — headless is React-specific, not framework-agnostic                                                                                |
| **Missing packages** referenced in Cursor rules | `@repo/api`, `@repo/types`, `@repo/schemas` **do not exist** in this repo — ConMon consolidated into `@repo/domain-*` + `@repo/shared` (documentation drift) |

**No workspace circular dependencies detected** among published `workspace:*` edges.

---

## 5. Business Logic & Data Fetching

### Where things live

| Concern                        | Location                                                                        | Notes                                                                                                     |
| ------------------------------ | ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| **Zod schemas & DTO types**    | [`packages/domains/*/src/schemas/`](packages/domains/*/src/schemas/)            | Exported from package root `@repo/domain-*` + `@repo/shared`                                              |
| **Pure domain logic**          | [`packages/domains/*/src/services/`](packages/domains/*/src/services/)          | RBAC, inspection rules, analytics helpers, AI text builders                                               |
| **API validation (server)**    | `apps/api/src/routes/*` + shared schemas from `@repo/domain-*` + `@repo/shared` | API imports core schemas for request/response parity                                                      |
| **HTTP / API client**          | [`packages/shared/src/http.ts`](packages/shared/src/http.ts)                    | `fetch` + cookies; `setHeadlessConfig({ baseUrl })` from [`apps/web/src/main.tsx`](apps/web/src/main.tsx) |
| **TanStack Query hooks**       | [`packages/domains/*/src/api/`](packages/domains/*/src/api/)                    | Sites, cells, users, assignments, AI settings, audit, system settings, media presign, etc.                |
| **Web QueryClient**            | [`apps/web/src/lib/query-provider.tsx`](apps/web/src/lib/query-provider.tsx)    | Wraps app in `main.tsx`                                                                                   |
| **Auth client**                | `apps/web/src/lib/auth-client.ts`                                               | Better Auth client (not in core)                                                                          |
| **Offline / local state**      | `apps/web/src/lib/powersync/*`, `apps/web/src/hooks/use-local-hierarchy.ts`     | PowerSync SQLite + hybrid enrichment (local + REST)                                                       |
| **App-specific orchestration** | `apps/web/src/hooks/*`, `apps/web/src/components/**`                            | e.g. `use-assignment-work-items.ts` merges PowerSync data, headless `apiRequest`, core pure functions     |
| **Mobile data fetching**       | Minimal — `@tanstack/react-query` in deps, no `@repo/domain-*` + `@repo/shared` | Scaffold phase                                                                                            |
| **Prisma / DB access**         | `packages/database` + `apps/api` only                                           | Enforced by ESLint for `apps/web`                                                                         |

### Duplication and split-brain risks

1. **Offline vs online paths:** Inspection and hierarchy logic is **split** between PowerSync repos (`apps/web/src/lib/powersync/`) and REST/headless hooks. Core exports shared **types and pure functions** (e.g. `resolveAssignmentCells`, `buildHeatMapCells`) used by web hooks — good — but **sync protocol logic remains web-local**.

2. **Axios vs fetch:** Cursor rules and `package.json` mention Axios/`@repo/api`; **neither a shared `packages/api` nor Axios usage exists** in application TS. Actual pattern: core headless `fetch`. `axios` in web/mobile `package.json` appears **unused** (dead dependency risk).

3. **Mobile vs web domain:** Mobile rules still reference `@repo/schemas` / `@repo/api`; mobile does not consume `@repo/domain-*` + `@repo/shared` — **future duplication risk** when mobile ships inspections.

4. **Assignment UI helpers:** Small orchestration in [`apps/web/src/components/assignments/assignment-mutations.ts`](apps/web/src/components/assignments/assignment-mutations.ts) (toast + headless errors) — acceptable presentation glue, not schema duplication.

5. **API duplication:** API and core share schemas (good). Some serialization/RBAC helpers live in `apps/api/src/lib/*` while similar concepts exist in core — **watch for drift** on inspection upload, site access, audit.

### Data flow (simplified)

```mermaid
flowchart TB
  subgraph client [apps/web]
    UI[React pages/components]
    RQ[TanStack Query]
    PS[PowerSync SQLite]
    HC["@repo/domain-*/api (React Query) and @repo/shared/http"]
  end
  subgraph server [apps/api]
    EXP[Express routes]
    BA[Better Auth]
    MA[Mastra AI]
  end
  subgraph data [Data layer]
    PRISMA["@repo/database prisma"]
    PG[(PostgreSQL)]
    S3[MinIO S3]
  end
  UI --> RQ
  UI --> PS
  RQ --> HC
  HC -->|fetch REST| EXP
  PS -->|sync| EXP
  EXP --> PRISMA
  EXP --> S3
  BA --> PRISMA
  PRISMA --> PG
```

---

## 6. Pain Points & Coupling

### Architectural strengths

- Clear **DDA split:** product logic in `@repo/domain-*` + `@repo/shared`, platform in `@repo/*`, apps largely presentation-only (web passes DB import checks).
- **Single schema source** for API + web forms (core Zod).
- **Explicit Turbo ordering** for theme build and Prisma generate before typecheck/test/build.
- **Strong lint gates:** Oxlint pre-commit + ESLint CI + import boundary rules.

### Tight coupling and hotspots

| Issue                                          | Severity                   | Detail                                                                                                                                                                      |
| ---------------------------------------------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Monolithic headless hooks file**             | Medium                     | ~800-line `hooks.ts` couples all REST resources; hard to navigate, test in isolation, and tree-shake mentally                                                               |
| **React-bound “headless”**                     | Medium                     | Core headless requires React + TanStack Query peer — not reusable from non-React clients without duplication                                                                |
| **PowerSync logic in web only**                | High (for offline product) | Offline inspection path is **not** in core; mobile Phase 7 will need a deliberate extraction or second implementation                                                       |
| **Mobile without core**                        | High                       | `@repo/mobile` has no `@repo/domain-*` + `@repo/shared` — largest cross-surface consistency risk                                                                            |
| **`@repo/ui` surface area**                    | Medium                     | Large shadcn catalog + motion/marketing components + `recharts`/`gsap` — apps depend on a **broad** UI package (not a “god types” package, but a **fat presentation tier**) |
| **Auth → database at import time**             | Low–Medium                 | `@repo/auth` always pulls `@repo/database`; acceptable for monolith API, but prevents auth-only testing without DB                                                          |
| **API script Prisma usage**                    | Low                        | Seed/e2e scripts under `apps/api/scripts` import `@repo/database` directly (expected; not app presentation)                                                                 |
| **Template doc drift**                         | Medium                     | `.cursor/rules` reference `@repo/types`, `@repo/schemas`, `@repo/api` — **absent in repo**; misleads agents and reviewers                                                   |
| **Unused dependencies**                        | Low                        | `axios` in web/mobile `package.json` without TS imports                                                                                                                     |
| **Dual UI primitives**                         | Low                        | `@base-ui/react` present in `@repo/ui` while Radix is canonical — discipline required to avoid mixed patterns                                                               |
| **React in server-adjacent packages**          | Low                        | `@repo/auth` and `@repo/email` depend on `react` — normal for Better Auth + React Email, but blurs “server-only” mental model                                               |
| **`apps/web` path alias to `packages/ui/src`** | Low                        | `tsconfig` maps `@repo/ui/*` to source, not package exports — can bypass package boundary during dev                                                                        |

### Platform leak check (shared packages)

| Check                                                                        | Result                                        |
| ---------------------------------------------------------------------------- | --------------------------------------------- |
| `window` / `document` / `localStorage` in `domains/* (see packages/domains)` | **None found**                                |
| `react-native` / Expo in `packages/ui`                                       | **None found**                                |
| `@repo/ui` imported from mobile app                                          | **Blocked by ESLint** (`appsOnlyImportRules`) |
| Prisma in `apps/web`                                                         | **None found** (API/scripts only)             |

### Giant shared packages

- **No `packages/types` or `packages/utils`** — good; domain types live in product core.
- **`@repo/ui`** is the largest shared module by file count (~67 components) — appropriate for a design system but increases upgrade/review cost.
- **`hooks.ts`** in core functions as a **logical monolith** similar to a deprecated “api hooks” package.

### Recommended review questions for externals

1. Should PowerSync repositories move into `@repo/domain-*` + `@repo/shared` (or `./headless/offline`) before mobile ships?
2. Should `hooks.ts` split by domain (hierarchy, users, ai, settings) with stable query-key modules?
3. When should mobile adopt `@repo/domain-*` + `@repo/shared` and share headless hooks vs native-specific data layer?
4. Should unused `axios` and template-only package references be removed to reduce confusion?
5. Is Express+Bun monolith API the long-term boundary, or will read models / BFF split be needed at scale?

---

## Appendix: Workspace inventory

| Path                      | Package name             | In `workspaces` glob |
| ------------------------- | ------------------------ | -------------------- |
| `apps/web`                | `web`                    | `apps/*`             |
| `apps/api`                | `api`                    | `apps/*`             |
| `apps/mobile`             | `@repo/mobile`           | `apps/*`             |
| `apps/marketing`          | `@repo/marketing`        | `apps/*`             |
| `apps/storybook`          | `@repo/storybook`        | `apps/*`             |
| `apps/storybook-native`   | `@repo/storybook-native` | `apps/*`             |
| `packages/*` (7 packages) | see §4                   | `packages/*`         |
| `e2e`                     | `@repo/e2e`              | explicit root entry  |

---

_End of audit — generated from repository inspection only; versions reflect `package.json` / lockfile at audit time._
