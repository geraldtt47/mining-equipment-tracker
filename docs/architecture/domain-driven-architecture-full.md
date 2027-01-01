> **Maintained docs:** [domain-driven-architecture/README.md](./domain-driven-architecture/README.md). This file remains the full spec; prefer the hub for new sections and day-to-day updates.

Domain-Driven Architecture (DDA) blueprint perfectly structures your startup template. By utilizing Bun as your runtime, dependency installer, and test runner, we can enforce strict architectural isolation while achieving incredibly fast execution speeds.

Below is the complete architectural layout, folder topology, and automated testing plan designed for your setup.

---

🏛️ The Complete Domain-Driven Folder Topology

Every core business feature (e.g., Auth, Payments, Projections) is self-contained. It houses its own domain logic, state schemas, and subpath-exported headless components.

text  
├── apps/  
│ ├── api/ \# Hono or Express API backend (Runs on Bun)  
│ ├── desktop/ \# Tauri \+ Vite Desktop Client (Consumes @repo/ui)  
│ ├── marketing/ \# Next.js 15 + Payload CMS v3 (blog, ecommerce, SEO)  
│ ├── docs/ \# The applications documentation using Fumadocs  
│ ├── mail-preview/ \# Preview application for mail template dev  
│ ├── feedback/ \# Next.js App Router (Feature request board like ship.convex.dev)  
│ ├── mobile/ \# Expo React Native App (Consumes @repo/ui-mobile \+ Uniwind)  
│ ├── dashboard/ \# React \+ Vite authenticated product shell (default)  
│ ├── storybook/ \# Web UI catalog (@repo/storybook, :6006)  
│ ├── storybook-native/ \# RN Storybook stub (awaits @repo/ui-mobile)  
│ ├── web/ \# RozeBud ONLY — Next.js budget-monolith (legacy)  
│ ├── cli/ \# Commander.js ops / migration / admin CLI  
│ └── mcp/ \# MCP server surface (packages/ai / Mastra tools), MCP App for the platform  
│  
└── packages/  
├── prisma/ \# Postgres schema, migrations, Prisma client (@repo/prisma)  
├── api/ \# Unified tRPC/Hono Network Router Contract Layer  
├── theme/ \# Design tokens (Shadcn Lyra variables \+ Font TTF/WOFF2)  
├── ui/ \# Shadcn Components (Tailwind CSS for Web & Desktop)  
├── ui-mobile/ \# React Native Reusables (Uniwind for Expo Mobile)  
├── state/ \# Core Zustand state engine (UI-agnostic stores)  
├── utils/ \# Shared pure JavaScript/TypeScript helpers  
│  
\# \--- DOMAIN-DRIVEN FEATURE PACKAGES (Logic \+ Domain Schema \+ Headless UI) \---  
├── auth/ \# Better Auth implementation \+ useOrg/useAuth Headless UI  
├── payments/ \# Paystack (Default), PayFast, Yoco \+ Subscription Headless UI  
├── projections/ \# SaaS revenue/credit projections + headless (RozeBud reference)  
├── knowledge-base/ \# RAG ingest, vector ports, headless KB admin (RozeBud reference)  
├── document-extraction/ \# Document conversion providers \[local (default), docling, mock\]  
├── i18n/ \# Translation JSON matrices \+ Language Switcher Headless UI  
├── mail/ \# Transporters (Resend, Postmark, Nodemailer)  
├── notifications/ \# In-app notifications, push triggers, user preferences  
├── storage/ \# Storage with providers \[Minio (default), AWS S3\]  
├── logs/ \# Error/log provider switch \[sentry (default), grafana\]  
├── observability/ \# OTel init + facade over @repo/logs + Langfuse config  
├── audit/ \# Who/what/when audit write API  
├── http-client/ \# Base Axios factories/instances and auth interceptors.  
└── flags/ \# System-wide flags setup with GrowthBook  
│  
\# \--- PRODUCT DOMAIN (per fork — scaffolded, not copied between products) \---  
├── _scaffold/  
│ └── product-core/ \# Copied by `scaffold:product` CLI → packages/<name>-core  
└── example-core/ \# Generic Todo sample in bare GitHub template (@example/core)

---

## RozeBud reference implementation

The generic topology above is extended by **production-hardened modules** extracted from the [RozeBud](https://github.com/) monorepo (see [template-extraction-plan.md](./template-extraction-plan.md) and [dda-migration-plan.md](./dda-migration-plan.md)).

| Module                             | Package                     | What new clones inherit                                                                                                       |
| ---------------------------------- | --------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Admin projections                  | `@repo/projections`         | Credit-based P&L, growth timeline, churn, live/hybrid data basis, PDF export, headless `useProjectionModel`                   |
| Knowledge base / RAG               | `@repo/knowledge-base`      | PDF + URL ingest, pg-boss pipeline, SSE progress, swappable vector/storage/queue/document-extraction ports, headless KB admin |
| Document extraction                | `@repo/document-extraction` | Convert PDF/Markdown/DOCX before chunking — `local` (default), `docling` (`docling-sdk` + API key), `mock`                    |
| Social scheduler (reference fork)  | `@trampit/core`             | **External repo only** — Meta tokens, `posts_master`, JIT queue; copy the _pattern_, not the package                          |
| Construction marketplace (example) | `@jengr/core`               | Scaffolded per product via `scaffold:product --name jengr`                                                                    |

**RozeBud (shipping product)**: stays **single-tenant**, `billing: domain-payments` (`@repo/payments`), **no** Organization plugin, **no** `better-auth-paystack`. Dogfoods golden packages; does not adopt full template app topology.

**GitHub template default**: Vite-first split (`apps/dashboard` + `apps/marketing` + optional apps). **Not** fullstack Next.js.

**Budget / client exception**: `topology: budget-monolith` — single Next.js app with versioned routes `app/api/v1/*`, `app/api/v2/*` for cheaper single-deploy projects.

**Hybrid schemas (RozeBud template)**: `@repo/schemas` and `@repo/types` may hold **cross-cutting API contracts**. Feature-specific Zod schemas live in domain packages (`@repo/projections`, `@repo/knowledge-base`, `@repo/payments`, `packages/<product>-core`).

Implementation status: tracked in [template-extraction-plan.md](./template-extraction-plan.md) phases TE-0 … TE-6. Architectural decisions: [dda-migration-plan.md](./dda-migration-plan.md) § Template architecture decisions (June 2026).

---

## Template architecture addendum (June 2026)

Consolidated decisions for the **GitHub template** and product forks (Trampit, Jengr, etc.). RozeBud implements a subset as the live reference product.

### Three-tier package taxonomy

| Tier                   | Purpose                         | In bare GitHub template?                      | Examples                                                                                                                            |
| ---------------------- | ------------------------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| **1 — Platform**       | Reusable infra every SaaS needs | Yes                                           | `@repo/auth`, `@repo/database`, `@repo/payments`, `@repo/theme`, `@repo/prisma`, `@repo/logs`, `@repo/observability`, `@repo/audit` |
| **2 — Golden modules** | Optional RozeBud extractions    | Optional presets                              | `@repo/projections`, `@repo/knowledge-base`                                                                                         |
| **3 — Product domain** | One product’s business logic    | `example-core` only; real products scaffolded | `@trampit/core`, `@jengr/core` (`@<product>/core` naming)                                                                           |

**Dependency rules**

- Product → platform allowed. Platform → product **forbidden**.
- No cross-product imports (`@trampit/core` ↔ `@jengr/core`).
- Apps must not import `@repo/prisma`, `convex/react`, or `convex/_generated` directly.

### Project presets (layered configuration)

| Layer              | Controls                                                                                 | Example                                                             |
| ------------------ | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| **Preset file**    | `presets/trampit.sa.ts` — topology, tenancy, billing, `DATABASE_PROVIDER`, `enabledApps` | `scaffold:product` writes this                                      |
| **Environment**    | Secrets + deploy overrides                                                               | `BETTER_AUTH_SECRET`, `PAYSTACK_SECRET_KEY`, `TURNSTILE_SECRET_KEY` |
| **Headless flags** | UI visibility only (not runtime plugin registration)                                     | `useAuthFeatures()`, org switcher hidden until shipped              |

Apps pass an explicit preset, e.g. `createAuth({ preset: "trampit" })` in the app glue layer — template forks change one import/preset name.

### Billing

| Track                                      | Billing owner                                                   | When                                                              |
| ------------------------------------------ | --------------------------------------------------------------- | ----------------------------------------------------------------- |
| **RozeBud**                                | `@repo/payments` (Paystack / PayFast / Yoco)                    | Production product                                                |
| **Template `billing-separated`** (default) | `@repo/payments`                                                | Multi-provider, credits/quotas (RozeBud extraction)               |
| **Template `billing-integrated`**          | `@alexasomba/better-auth-paystack` or Better Auth Stripe plugin | Region-specific clone; **one auth billing plugin per deployment** |

Do not run auth Paystack plugin and `@repo/payments` Paystack provider for the same checkout flows. AI credits / usage metering stay in `@repo/payments` and layer on top of either checkout preset.

### Auth (`@repo/auth`)

**Configuration lives in `@repo/auth` only.** Apps mount HTTP — they do not define plugins inline.

| Topology        | Auth HTTP mount                                          | `BETTER_AUTH_URL`          |
| --------------- | -------------------------------------------------------- | -------------------------- |
| Convex MVP      | `convex/http.ts` + Convex adapter                        | Convex deployment site URL |
| Postgres split  | `apps/api` at `/auth/*` (Hono helper: `mountAuthOnHono`) | API origin                 |
| Budget monolith | `apps/marketing` at `/api/auth/*`                        | Marketing origin           |

**RozeBud preset plugins (security bundle)**: 2FA, passkey, captcha (when keys set), HIBP, harmony, last login, admin; social providers when OAuth env set; **no** Organization, JWT, device auth, or auth Paystack.

**Template-only**: Organization + `better-invite`, tenancy modes, devtools / OpenAPI / test-utils (dev-gated). See tenancy table below.

**Client**: all shells use `@repo/auth/client` + `@repo/auth/headless` pointed at the preset’s public auth URL.

### Tenancy (template only — not RozeBud)

Modeled after [supastarter organization config](https://supastarter.dev/docs/nextjs/organizations/configure):

| `tenancy` mode | Behavior                                            |
| -------------- | --------------------------------------------------- |
| `single`       | Organization plugin off; user-scoped data           |
| `multi`        | Org plugin on; switcher + invites (`better-invite`) |
| `multi-hidden` | Org model on; UI hidden (single visible workspace)  |
| `invite-only`  | `enableSignup: false` + org invitations             |

### Database split (`@repo/prisma` + `@repo/database`)

| Package                   | Owns                                                                                       |
| ------------------------- | ------------------------------------------------------------------------------------------ |
| **`@repo/prisma`**        | `schema.prisma`, migrations, `prisma` client — **only when `DATABASE_PROVIDER=postgres`**  |
| **`@repo/database`**      | Repository **ports**, adapter factory, **`./headless`** data hooks — **no** product tables |
| **`convex/`** (repo root) | Convex schema, queries, mutations, crons — **only when `DATABASE_PROVIDER=convex`**        |

Product tables and queries (e.g. Trampit `posts_master`) live in **`packages/<product>-core`**, not in `@repo/database`.

### Marketing database split (Payload CMS — `apps/marketing`)

When `apps/marketing` uses **Payload CMS v3**, it owns a **separate Postgres database** on the same server as the product app. Do **not** unify Prisma and Payload Drizzle migrations.

| Database                                 | ORM / migrations                            | Connection env                | Owns                                                                                                  |
| ---------------------------------------- | ------------------------------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------- |
| `*_app` (e.g. `rozebud_app`)             | Prisma (`@repo/database`)                   | `DATABASE_URL`                | Better Auth `User` / `Session`, product tables, pgvector (`kb_embeddings`), Mastra product agents     |
| `*_marketing` (e.g. `rozebud_marketing`) | Payload Drizzle (`@payloadcms/db-postgres`) | `MARKETING_DATABASE_URL`      | CMS collections, ecommerce catalog, shop orders, pgvector (marketing agents), Mastra marketing agents |
| `*_test` (e.g. `rozebud_test`)           | Prisma (E2E)                                | `DATABASE_URL` in `.env.test` | Playwright isolation — see [docs/testing/e2e-test-database.md](./docs/testing/e2e-test-database.md)   |

**Rules**

- Two migrate commands: `bun run db:migrate` (Prisma) vs `payload migrate` in `apps/marketing`.
- Never point Prisma at Payload tables or run Payload `push` against the app database.
- **No `packages/drizzle`** — Payload owns Drizzle in `apps/marketing/migrations/`; Prisma owns `packages/database`.
- **pgvector**: `CREATE EXTENSION vector` on **each** logical database that needs vectors (`*_app`, `*_marketing`, `*_test`). No shared vector tables across DBs.
- **Mastra**: separate config per app (`apps/web/mastra`, future `apps/marketing/mastra`); distinct `OTEL_SERVICE_NAME` and DB URLs.
- **Better Auth** stays on Prisma (`@repo/auth` → `@repo/database`). Payload `users` collection is for **CMS editors only**, not shop customers.

Canonical runbook: [domain-driven-architecture/06-postgres-multi-database.md](./domain-driven-architecture/06-postgres-multi-database.md). Implementation plan: [plans/marketing-payload/](./plans/marketing-payload/).

### Observability (`@repo/logs` + `@repo/observability`)

**Package roles**

| Layer        | Package               | Role                                                                                        |
| ------------ | --------------------- | ------------------------------------------------------------------------------------------- |
| Errors/logs  | `@repo/logs`          | `LOGS_PROVIDER=sentry` (default) \| `grafana` — **one active backend**                      |
| Facade       | `@repo/observability` | Re-exports `@repo/logs` + `initObservability()` (OTel) + unified config                     |
| Traces       | OTel (optional peers) | `OBSERVABILITY_TRACES=otel` + `OTEL_EXPORTER_OTLP_ENDPOINT`                                 |
| AI telemetry | Langfuse              | `OBSERVABILITY_AI=langfuse` + `LANGFUSE_PUBLIC_KEY`, `LANGFUSE_SECRET_KEY`, `LANGFUSE_HOST` |
| Audit        | `@repo/audit`         | Intentional who/what/when writes (complement to observability)                              |

**Exclusive vs parallel switches**

Provider env vars fall into two categories. Do not confuse them.

| Category                      | Env examples                                                         | Rule                                                                                                                                                           |
| ----------------------------- | -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Exclusive** (pick one)      | `LOGS_PROVIDER`, `STORAGE_PROVIDER`, `PAYMENTS_PROVIDER`             | Only the active provider receives new traffic. You cannot set `LOGS_PROVIDER=sentry` and `grafana` at once — the last-resolved value wins via a single switch. |
| **Parallel** (stack together) | `OBSERVABILITY_TRACES`, `OBSERVABILITY_AI` alongside `LOGS_PROVIDER` | Traces (OTel → SigNoz) and AI telemetry (Langfuse) run **in addition to** the chosen error backend.                                                            |

**You cannot** send `captureException` to both Sentry and Grafana Loki simultaneously. Switching `LOGS_PROVIDER` from `sentry` to `grafana` moves **new** errors to Loki; historical events remain in the old system.

**Example stacks** (valid combinations)

| Stack name                        | Errors (`LOGS_PROVIDER`) | Traces                               | AI                          | Typical host                      |
| --------------------------------- | ------------------------ | ------------------------------------ | --------------------------- | --------------------------------- |
| Cloud errors + self-hosted traces | `sentry`                 | `OBSERVABILITY_TRACES=otel` → SigNoz | `OBSERVABILITY_AI=langfuse` | Sentry SaaS + VPS SigNoz/Langfuse |
| All self-hosted                   | `grafana` (Loki)         | `otel` → SigNoz or Grafana Tempo     | `langfuse`                  | Dokploy VPS                       |
| Errors only (minimal)             | `sentry`                 | `off`                                | `off`                       | Sentry SaaS                       |
| Dev / local                       | unset or `sentry`        | `off`                                | `off`                       | Console fallback when DSN missing |

```bash
# Example: Grafana Loki + SigNoz + Langfuse (all self-hosted on VPS)
LOGS_PROVIDER=grafana
GRAFANA_LOKI_URL=https://loki.your-vps.internal/loki/api/v1/push
OBSERVABILITY_TRACES=otel
OTEL_SERVICE_NAME=rozebud-web
OTEL_EXPORTER_OTLP_ENDPOINT=https://signoz.your-vps.internal:4318
OBSERVABILITY_AI=langfuse
LANGFUSE_PUBLIC_KEY=pk-lf-...
LANGFUSE_SECRET_KEY=sk-lf-...
LANGFUSE_HOST=https://langfuse.your-vps.internal
```

Apps import **`@repo/observability`** (facade) and call `initLogs()` / `initObservability()` from `instrumentation.ts` — never direct Sentry or Langfuse SDK calls in apps. Details: [packages/observability/README.md](./packages/observability/README.md), [packages/logs/README.md](./packages/logs/README.md), operator guide [docs/manual/09-observability-vps.md](./docs/manual/09-observability-vps.md).

### Storage provider switch (`@repo/storage`)

`STORAGE_PROVIDER=minio` (default) \| `aws` — **exclusive**, same semantics as logs and payments.

The database stores **provider-neutral** object URIs (`s3://bucket/key`). Reads and writes always use the **currently configured** S3 client. Flipping `STORAGE_PROVIDER` without migrating objects means **existing files become unreachable** (404) because the app will look on the new backend for the same bucket/key paths.

**Before cutover MinIO → AWS S3**

1. Create matching buckets on AWS (or target S3-compatible host).
2. Copy all objects preserving bucket names and keys (`aws s3 sync`, `rclone`, or MinIO `mc mirror`).
3. Verify spot-check downloads against `filePath` values in Postgres.
4. Update env (`STORAGE_PROVIDER=aws`, `AWS_REGION`, credentials).
5. Deploy; monitor KB, avatars, and uploads.

There is **no** dual-read or “old on MinIO, new on S3” mode in `@repo/storage`. See [packages/storage/README.md](./packages/storage/README.md) § Provider migration.

### Database-driven app topology

|---------------------|--------------|-------------|---------|
| `convex` | `convex/` | **No** | Convex crons / actions |
| `postgres` | `apps/api` (Hono on Bun) + `@repo/prisma` | **Yes** | pg-boss / Queuebase / `apps/api` jobs |
| `mongodb` | `apps/api` + Mongo adapter | **Yes** | Same as postgres |
| `budget-monolith` | `apps/marketing` `api/v1`, `api/v2` | **No** | Route handlers or external worker |

### App catalog (`enabledApps` per preset)

| App                          | Stack                                          | Role                                                                             |
| ---------------------------- | ---------------------------------------------- | -------------------------------------------------------------------------------- |
| `apps/dashboard`             | React + Vite                                   | Authenticated product UI (default shell)                                         |
| `apps/web`                   | Next.js 15                                     | **RozeBud only** — budget-monolith product + API + Mastra (not in bare template) |
| `apps/marketing`             | Next.js 15 + Payload CMS v3 (blog / ecommerce) | SEO, pricing, landing, shop; storefront uses `@repo/ui` + `@repo/theme`          |
| `apps/storybook`             | Storybook 8                                    | Web UI catalog (`@repo/storybook`); dev on `:6006`                               |
| `apps/storybook-native`      | RN Storybook                                   | Mobile component catalog stub until `@repo/ui-mobile`                            |
| `apps/mobile`                | Expo + React Native                            | iOS / Android                                                                    |
| `apps/desktop`               | Tauri + Vite                                   | Desktop; shares `@repo/ui` with dashboard                                        |
| `apps/api`                   | Hono on Bun                                    | REST/OpenAPI — **postgres / mongodb only**                                       |
| `apps/cli`                   | Commander.js                                   | Migrations, seeds, ops                                                           |
| `apps/mcp`                   | MCP server                                     | Exposes `packages/ai` / Mastra tools                                             |
| `apps/feedback`              | Next.js thin shell                             | Public roadmap / voting — domain in `@repo/feedback`                             |
| `apps/docs` / `mail-preview` | Fumadocs / previews                            | Dev and docs                                                                     |

**Payload CMS** = marketing content, blog, and ecommerce catalog (`@payloadcms/plugin-ecommerce`). Public storefront routes use `@repo/ui` + `@repo/theme`; Payload `/admin` keeps Payload's admin UI. **Feature requests / upvotes** = `@repo/feedback` + in-app hooks in dashboard/mobile — not Payload.

**Marketing stack (when `apps/marketing` is enabled)**

- **CMS**: Payload v3 (`@payloadcms/next`, `@payloadcms/db-postgres`, `@payloadcms/plugin-ecommerce`, `@payloadcms/storage-s3`)
- **UI**: Public routes → `@repo/ui` + `@repo/theme`; admin → Payload UI
- **Auth (hybrid)**: Better Auth for shoppers + SaaS users (`@repo/auth` at `/api/auth/*`); Payload admin login separate; guest checkout allowed
- **Storage**: MinIO via `@payloadcms/storage-s3` (S3-compatible; marketing buckets on shared Dokploy MinIO)
- **DB**: `MARKETING_DATABASE_URL` → separate database; Drizzle migrations owned by Payload only
- **Payments**: Custom Payload `PaymentAdapter` → `@repo/payments` (Paystack / PayFast / Yoco) — not Payload's default Stripe-only path

Bare template ships **platform packages + `example-core`**. Full product packages (e.g. `@trampit/core`) live in **separate reference repos**.

### Data headless layer (`@repo/database/headless`)

Apps and product hooks **must not** import `convex/react` or call `@repo/api` directly for domain data.

Product hooks (e.g. `@trampit/core/headless/use-post-calendar`) declare **dual transport** config:

```typescript
useRepositoryQuery({
  queryKey: ["posts", "calendar", organizationId],
  convex: { query: api.posts.listByOrganization, args: { organizationId } },
  http: { path: `/v1/organizations/${organizationId}/posts` },
})
```

`@repo/database/headless` provides:

- `useRepositoryQuery` — TanStack Query cache on both sides; Convex live updates vs HTTP `queryFn`
- `useRepositoryMutation` — same `mutate` / `isPending` surface for React Hook Form submits
- `useRepositorySubscription` — Convex live vs poll / SSE on postgres

**Invalidation (default + override)**: mutations apply smart invalidation automatically (Convex live refresh; HTTP invalidates matching `queryKey` prefixes). Hooks may pass `invalidateKeys` for explicit control.

Forms stay transport-agnostic: `zodResolver(productSchema)` → `mutate(values)` only.

### Scaffold workflow (new project from template)

1. GitHub **Use this template** → `my-saas-monorepo`
2. `bun run scaffold:product --name trampit` → `packages/trampit-core/` from `_scaffold/product-core/`
3. `bun run scaffold:preset --topology split --db convex --billing auth-paystack --tenancy multi --region za`
4. Register workspace; set `DATABASE_PROVIDER`, auth URL, payment keys
5. Implement product repositories; apps import `@trampit/core` and `@trampit/core/headless`

### Preset compatibility matrix (examples)

| Product      | Topology                        | Tenancy  | Billing           | DB (MVP)               | Apps                         |
| ------------ | ------------------------------- | -------- | ----------------- | ---------------------- | ---------------------------- |
| Trampit SA   | split                           | `multi`  | `auth-paystack`   | `convex`               | dashboard, marketing, mobile |
| Trampit West | split                           | `multi`  | `auth-stripe`     | `convex` or `postgres` | same + theme swap            |
| Jengr        | split                           | `multi`  | `domain-payments` | `convex`               | dashboard, marketing, mobile |
| RozeBud      | `budget-monolith` / legacy Next | `single` | `domain-payments` | `postgres`             | `apps/web` (legacy)          |
| Waitlist MVP | split minimal                   | `single` | off               | `convex`               | marketing only               |

Regional clones = **separate deploy + preset** (never two auth billing plugins on one instance).

### Portable template kit (`template-kit/`)

Forks install AI context, Cursor rules, Docker, and CI without copying RozeBud-specific files:

```bash
bun run template:install -- --target ../your-product --name "Your Product" --slug your-product --copy-blueprint
```

Ships: `AGENTS.md`, `CONTEXT.md`, generic rules (`dda-architecture`, `code-standards`), topology-scoped rules, `docker-compose.yml`, `.github/workflows/ci-cd.yml`. See [docs/template-kit.md](./docs/template-kit.md).

---

### Anatomy: `packages/example-core` (bare template)

The GitHub template includes a minimal product package so forks see the full pattern before scaffolding a real domain.

```text
packages/example-core/
├── package.json          # name: "@example/core"
├── src/
│   ├── index.ts          # repository factories (server-safe)
│   ├── schema.ts         # Zod: CreateTodoInput, Todo
│   ├── ports/
│   │   └── todo-repository.ts
│   ├── repositories/
│   │   └── create-todo-repository.ts
│   └── headless/
│       ├── index.ts
│       ├── use-todos.ts
│       └── use-create-todo.ts   # dual convex + http config
└── src/__tests__/
```

Real products replace `example-core` with `packages/<product>-core` via `scaffold:product`. Reference implementation: **Trampit** repo (`@trampit/core` — Meta scheduling, `posts_master`, JIT workers in `convex/`).

---

🎨 Cross-Platform Core Design Packages

Your primitive components are neatly categorized into environment-specific libraries, completely eliminating compilation or build crashes while reading configuration tokens from a single source of truth.

packages/theme

Houses your design system attributes based on the Shadcn Lyra Preset (flat borders radius: 0px, tactical dividers, and strict technical spaces). It exports pure design tokens and CSS variables.

- Web, Desktop, and Marketing Configs: Tapped directly into standard Tailwind tailwind.config.js setups.
- Mobile Expo Config: Read via your specialized apps/mobile/tailwind.config.js script to compute native runtime styles.

packages/ui vs packages/ui-mobile

- packages/ui: Houses your Shadcn building blocks, explicitly restricted to Web DOM elements (div, button, span).
- packages/ui-mobile: Houses your React Native Reusables formatted using native syntax (View, Text, TouchableOpacity) styled via Uniwind.

---

🧩 Anatomy of a Domain Feature Package: packages/projections

**RozeBud reference module** — not a toy MAU/churn spreadsheet. This package powers admin SaaS modeling: credit-based P&L, growth timelines, churn, live/hybrid production snapshots, marketing economics, recommendations, and PDF export. Implementation: [template-extraction-plan.md](./template-extraction-plan.md) phases TE-1 and TE-2.

**Composition**: depends on `@repo/payments` for margin analysis and credit economics. Pure math stays in `.`; React hooks in `./headless`.

1\. Configure Subpath Entrypoints (packages/projections/package.json)

json  
{  
"name": "@repo/projections",  
"version": "1.0.0",  
"private": true,  
"main": "./src/index.ts",  
"exports": {  
".": "./src/index.ts",  
"./headless": "./src/headless/index.ts"  
},  
"dependencies": {  
"@repo/payments": "workspace:*",  
"zod": "^3.0.0",  
"zustand": "^5.0.0"  
}  
}

2\. Pure domain exports (src/index.ts)

Key pure functions (no React, no database):

- `computeSubscriberProjection` — monthly revenue, COGS, profit from tier mix + credit utilization
- `simulateGrowthTimeline` / `solveAcquisitionsForProfitTarget` — growth planning with optional churn
- `buildProjectionInsights` / `buildChurnInsights` / `buildMarketingInsights` — structured insight cards
- `buildProjectionRecommendations` — actionable admin recommendations
- `blendSubscriberCounts` — live/hybrid data basis blending

Schemas: subscriber counts per tier (free, basic, pro), utilization rates, profit targets, acquisition rates, churn %, data basis (`hypothetical` | `live` | `hybrid`).

3\. Headless layer (src/headless/index.ts)

Network adapter + Zustand store + orchestration hook. Zero markup.

typescript  
export interface ProjectionNetworkAdapter {  
fetchMarginAnalysis: () => Promise<CreditMarginAnalysisResult>;  
fetchLiveSnapshot: () => Promise<ProjectionLiveSnapshot>;  
}

export function useProjectionModel(adapter: ProjectionNetworkAdapter) {  
// TanStack Query for server economics + Zustand for inputs  
// useMemo for derived projection, insights, growth timeline  
return { inputs, projection, insights, growthTimeline, /* ... */ };  
}

**App skin** (stays in `apps/web`): admin tabs (Revenue & Profit, Growth & Timeline, Marketing, Recommendations), Recharts, PDF export sheet.

**Extraction source (RozeBud)**: `apps/web/lib/credit-pricing-subscriber-projection.ts`, `projection-growth-timeline.ts`, `projection-insights.ts`, `packages/state/src/projection-store.ts`, `apps/web/hooks/use-admin-projection-model.ts`.

---

🧩 Anatomy of a Domain Feature Package: packages/knowledge-base

**RozeBud reference module** — full RAG ingest pipeline with swappable infrastructure ports. Implementation: [template-extraction-plan.md](./template-extraction-plan.md) phases TE-3 and TE-4.

**Problem**: Every AI product needs ingest → chunk → embed → index → retrieve. This package encapsulates that pipeline with headless admin UI for uploads and progress tracking.

1\. Configure Subpath Entrypoints (packages/knowledge-base/package.json)

json  
{  
"name": "@repo/knowledge-base",  
"version": "1.0.0",  
"private": true,  
"exports": {  
".": "./src/index.ts",  
"./headless": "./src/headless/index.ts",  
"./vectors": "./src/vectors/index.ts",  
"./ingest": "./src/ingest/index.ts"  
},  
"dependencies": {  
"@repo/storage": "workspace:*",  
"zod": "^3.0.0"  
}  
}

2\. Provider ports (environment flags)

| Port                | Env flag                       | Default                       | RozeBud adapter                                                                                          |
| ------------------- | ------------------------------ | ----------------------------- | -------------------------------------------------------------------------------------------------------- |
| Object storage      | `STORAGE_PROVIDER`             | minio                         | `@repo/storage`                                                                                          |
| Vector store        | `VECTOR_PROVIDER`              | pgvector                      | Mastra `PgVector`                                                                                        |
| Job queue           | `KB_QUEUE_PROVIDER`            | pg-boss                       | pg-boss workers                                                                                          |
| Embeddings          | `EMBEDDING_MODEL`              | openai/text-embedding-3-small | AI SDK `embedMany`                                                                                       |
| Document extraction | `DOCUMENT_EXTRACTION_PROVIDER` | local                         | `@repo/document-extraction` (`local` \| `docling` via `docling-sdk` + `DOCLING_SERVE_API_KEY` \| `mock`) |

**Observability and marketing provider ports**

| Port            | Env flag                                 | Default | Package                            | Switch type                                        |
| --------------- | ---------------------------------------- | ------- | ---------------------------------- | -------------------------------------------------- |
| Errors / logs   | `LOGS_PROVIDER` / `OBSERVABILITY_ERRORS` | sentry  | `@repo/logs`                       | **Exclusive** — Sentry _or_ Grafana Loki, not both |
| Traces          | `OBSERVABILITY_TRACES`                   | off     | `@repo/observability` (OTel)       | **Parallel** — stacks with either error backend    |
| AI telemetry    | `OBSERVABILITY_AI`                       | off     | `@repo/observability` (Langfuse)   | **Parallel** — stacks with errors + traces         |
| Object storage  | `STORAGE_PROVIDER`                       | minio   | `@repo/storage`                    | **Exclusive** — migrate buckets before cutover     |
| Marketing DB    | `MARKETING_DATABASE_URL`                 | —       | Payload Drizzle (`apps/marketing`) | Separate database                                  |
| Marketing media | S3-compatible endpoint env               | minio   | `@payloadcms/storage-s3`           | **Exclusive** — migrate media before cutover       |

typescript  
export interface KbVectorStore {  
ensureIndex(indexName: string, dimension: number): Promise<void>;  
upsert(indexName: string, vectors: number[][], metadata: Record<string, unknown>[]): Promise<void>;  
query(indexName: string, embedding: number[], topK: number): Promise<KbChunkHit[]>;  
}

Document conversion is **not** inlined in knowledge-base: inject `DocumentConverter` from `@repo/document-extraction` (`getDocumentConverter()`). Default `local` needs no sidecar. Opt-in Docling Serve: UI off, API key required, compose at `template-kit/devops/docker/docker-compose.docling.template.yml`. Docling MCP for agents is deferred.

3\. Pure domain (src/index.ts)

- Source types: `pdf`, `url`, `markdown`, `docx`
- Job steps: `chunk` → `embed` → `index`
- Index names: `kb_embeddings`, `platform_kb_embeddings`
- Error taxonomy for failed ingest (categorized, retryable)
- Zod schemas for unified `POST /api/kb/sources` (multipart PDF or JSON URLs)

4\. Headless layer (src/headless/index.ts)

typescript  
export interface KbIngestAdapter {  
listSources: () => Promise<KbSourceRecord[]>;  
uploadPdf: (file: File) => Promise<{ sourceId: string }>;  
addUrls: (urls: string[]) => Promise<{ sourceIds: string[] }>;  
subscribeProgress: (sourceId: string, onEvent: (event: KbProgressEvent) => void) => () => void;  
deleteSource: (sourceId: string) => Promise<void>;  
retrySource: (sourceId: string) => Promise<void>;  
}

export function useKbSources(adapter: KbIngestAdapter) { /* list, filters, pagination _/ }  
export function useKbUpload(adapter: KbIngestAdapter) { /_ modal state, SSE progress */ }

**App skin** (stays in `apps/web`): `components/kb-management/*`, `/dashboard/kb`.

**Extraction source (RozeBud)**: `apps/web/lib/chunk-document-worker.ts`, `scrape-url-worker.ts`, `kb-vector-index.ts`, `components/kb-management/`, `app/api/kb/sources/*`.

**Ingest pipeline** (PDF + URL): upload to storage → enqueue job → **extract** (`@repo/document-extraction`) → chunk/scrape → embed → upsert vectors → SSE progress to admin UI. Docling is optional (`DOCUMENT_EXTRACTION_PROVIDER=docling`). See RozeBud [project-implementation-plan.md](./docs/product/project-implementation-plan.md) Phase 1 KB sequence diagram and [docs/docling-integration-plan.md](./docs/docling-integration-plan.md).

---

🧪 Automated Testing Strategy & Execution Layout

Your Target Testing Pyramid runs seamlessly inside Turborepo using Bun's native tooling combined with targeted browser environments. **Hub:** [domain-driven-architecture/11-testing-pyramid.md](./domain-driven-architecture/11-testing-pyramid.md) · **Mobile:** Maestro (`apps/mobile/maestro/flows/`) · **Quality gate:** [07-development-quality-gate.md](./domain-driven-architecture/07-development-quality-gate.md) (Husky + lint-staged).

      ▲
      ╱ ╲       E2E Testing (\~10%) \-\> Playwright
     ╱   ╲      Component Testing (\~20%) \-\> Vitest \+ RTL \+ MSW
    ╱     ╲     Unit & Integration (\~70%) \-\> Bun:test

╱\_\_\_\_\_\_\_╲

Layer 1: Unit & Integration (\~70%) — Powered by bun:test

- Target Scope: Zod schemas, API endpoints, payment webhooks, database queries.
- Why: bun:test is exceptionally fast, allowing you to run thousands of domain checks per second.
- Example Code (packages/projections/src/**tests**/subscriber-projection.test.ts):

typescript  
import { expect, test, describe } from "bun:test";  
import { computeSubscriberProjection } from "../subscriber-projection";

describe("Subscriber projection engine", () \=\> {  
test("computes monthly profit from tier mix and credit utilization", () \=\> {  
const result \= computeSubscriberProjection({  
subscriberCounts: { free: 500, basic: 200, pro: 50 },  
utilizationRates: { free: 0.1, basic: 0.5, pro: 0.8 },  
marginAnalysis: /* from @repo/payments */,  
});  
expect(result.monthlyProfitZar).toBeGreaterThan(0);  
});  
});

Use code with caution.

Layer 2: Component Verification (\~20%) — Powered by vitest \+ DOM Environment

- Target Scope: User interface features, navigation paths, form components, complex UI workflows.
- Why: Requires a simulated browser sandbox environment (jsdom) to track state transitions and clicks accurately.
- Example Code (packages/ui/components/loading-wrapper.test.tsx):

typescript  
import { describe, it, expect } from "vitest";  
import { render, screen } from "@testing-library/react";  
import { LoadingWrapper } from "./loading-wrapper";  
import React from "react";

describe("LoadingWrapper Component Safety Boundary", () \=\> {  
it("Should render an absolute skeleton grid structure when loading is enabled", () \=\> {  
render(  
\<LoadingWrapper isLoading={true} variant="card" count={3}\>  
\<div data-testid="actual-content"\>Dashboard Loaded\</div\>  
\</LoadingWrapper\>  
);  
expect(screen.queryByTestId("actual-content")).toBeNull();  
});  
});

Use code with caution.

Layer 3: End-to-End (E2E) Journeys (~10%) — Playwright (web) + Maestro (mobile device UI). See [docs/manual/07-maestro-mobile-testing.md](./docs/manual/07-maestro-mobile-testing.md).

- Target Scope: Critical business user paths (e.g., Signup ➡️ Create Workspace ➡️ Trigger Paystack Billing Gateway ➡️ Access App).
- Execution: Run exclusively on explicit developer commands or final production deployment pull requests.

### E2E database isolation (Postgres + pgvector)

When `DATABASE_PROVIDER=postgres`, E2E tests that touch persistence **must not** use the dev database.

| Database | Example name    | Used by                                      |
| -------- | --------------- | -------------------------------------------- |
| Dev      | `{{slug}}_db`   | `bun dev`, manual QA, seeds                  |
| Test     | `{{slug}}_test` | Playwright `global-setup`, golden-module E2E |

**Same Docker pgvector container, two logical databases.** Enable `CREATE EXTENSION vector` on the test DB. MinIO may be shared — admin UIs read Postgres, not the bucket.

```mermaid
flowchart LR
  subgraph docker ["pgvector :5433"]
    devDB["main_db"]
    testDB["main_test"]
  end
  devApp["turbo dev"] --> devDB
  e2e["Playwright webServer"] --> testDB
```

**Playwright contract**

1. `apps/<primary>/.env.test` holds `DATABASE_URL` for `*_test`
2. `global-setup` migrates + seeds via `.env.test` only (never dev `.env`)
3. `webServer.env` passes test `DATABASE_URL` to the app dev command
4. Do not reuse a dev server on the test port unless it already uses the test DB

**Golden module note (`@repo/knowledge-base`)**: KB E2E uploads create `kb_documents` / `kb_url_sources`. Unit tests mock the repository; E2E does not. Test DB isolation is the supported guard.

**Convex forks**: use a dedicated Convex test deployment — this pattern does not apply.

**Perceived performance (Postgres):** optimistic UI, TanStack Query, poll/SSE — [domain-driven-architecture/16-perceived-performance-and-data-sync.md](./domain-driven-architecture/16-perceived-performance-and-data-sync.md).

**AI / RAG / Mastra layering:** [domain-driven-architecture/04-packages-ai-and-rag.md](./domain-driven-architecture/04-packages-ai-and-rag.md).

**Deploy / Docker curriculum:** [docs/deployment/README.md](./docs/deployment/README.md) · hub index [12-docker-compose-deploy.md](./domain-driven-architecture/12-docker-compose-deploy.md).

Runbook: `docs/testing/e2e-test-database.md` (installed from `template-kit` when `--database postgres`).

---

📐 Structural Enforcement Guards (eslint.config.js)

To guarantee your system configurations are never bypassed by developers or your AI coding agent, add these path validation constraints to your root configuration:

javascript  
import importPlugin from "eslint-plugin-import";

export default \[  
{  
files: \["apps/web/\*\*/\*.tsx", "apps/desktop/\*\*/\*.tsx", "apps/mobile/\*\*/\*.tsx"\],  
plugins: { import: importPlugin },  
rules: {  
"import/no-restricted-paths": \["error", {  
zones: \[  
{  
// Block frontend apps from bypassing the API contract layer  
target: "./apps/\*\*/src/\*\*/\*",  
from: "./packages/database/\*\*/\*",  
message: "❌ Architectural Failure: Direct database package ingestion blocked. Fetch data cleanly via @repo/api definitions."  
},  
{  
// Block global schema dumpster anti-patterns  
target: "./apps/\*\*/src/\*\*/\*",  
from: "./packages/schema/\*\*/\*",  
message: "❌ Architectural Failure: Central schema folder deprecated. Target your shared domain package directly."  
}  
\]  
}\]  
}  
}  
\];

Use code with caution.
---

⚡ Central Pipeline Optimization Script

Add this streamlined test script directly inside your root package.json to leverage Bun's caching engine alongside Turborepo's execution pipeline:

json  
{  
"name": "startup-dda-template",  
"private": true,  
"scripts": {  
"dev": "turbo run dev",  
"build": "turbo run build",  
"lint": "turbo run lint",  
"test": "turbo run test \--concurrency=100%",  
"test:unit": "bun test \--env-file=.env.local"  
}

}

**Feature Request Board like ship.convex.dev**

Building a dedicated feature request and changelog board (exactly like [Ship by Convex](https://ship.convex.dev/)) as a modular package with a Headless UI is an excellent addition to your startup template. \[[1](https://ship.convex.dev/)\]

The application works by tracking feature posts, categorizing their status (e.g., Requested, Planned, In Progress, Completed), and managing user upvotes. \[[1](https://www.youtube.com/watch?v=nE1jIEfO1Mw), [2](https://ship.convex.dev/requests)\]

By packaging this under packages/feedback/, you can allow your Next.js marketing site to render a public-facing roadmap, your React Web dashboard to render an internal feature board, and your Expo mobile app to display a clean native feedback screen.

---

🏛️ Package Architecture Map

Following your strict domain-driven guidelines, all validation schemas, database abstraction wrappers, and React state controllers live inside a single domain folder.

text  
packages/feedback/  
├── package.json  
└── src/  
├── index.ts \# Core validation schemas & pure types  
├── types.ts \# Unified data fetching interface definitions  
└── headless/ \# Pure UI logic (Zustand \+ React Context Hooks)  
├── index.ts \# Main headless entry export mapping  
├── use-roadmap.ts \# Handles tabs, sorting, and voting state  
└── use-submit.ts \# Handles validation for new feature submissions

Use code with caution.
---

🧩 Step-by-Step Implementation Strategy

1\. Core Domain Schemas & Contracts (src/index.ts)

Define the types and validation parameters for your feature requests without importing any frontend styling components.

typescript  
import { z } from "zod";

export const FeedbackStatusSchema \= z.enum(\["requested", "planned", "in\_progress", "completed", "rejected"\]);  
export type FeedbackStatus \= z.infer\<typeof FeedbackStatusSchema\>;

export const FeatureRequestSchema \= z.object({  
title: z.string().min(5, "Title must be at least 5 characters long"),  
description: z.string().min(20, "Please provide a more descriptive summary"),  
category: z.string().default("general"),  
});  
export type FeatureRequestInput \= z.infer\<typeof FeatureRequestSchema\>;

export interface FeatureRecord {  
id: string;  
title: string;  
description: string;  
status: FeedbackStatus;  
upvotesCount: number;  
hasUpvoted: boolean;  
createdAt: number;  
}

Use code with caution.

2\. Create the Headless Roadmap Store Hook (src/headless/use-roadmap.ts)

This engine controls filtering tabs, sorting arrays, and handling real-time optimistic updates when a user clicks the vote button. It renders zero markup or layout wrappers.

typescript  
import { useState, useMemo, useTransition } from "react";  
import { type FeatureRecord, type FeedbackStatus } from "../index";

interface RoadmapNetworkAdapter {  
fetchRequests: () \=\> Promise\<FeatureRecord\[\]\>;  
castVote: (requestId: string) \=\> Promise\<void\>;  
}

export function useHeadlessRoadmap(adapter: RoadmapNetworkAdapter, initialData: FeatureRecord\[\] \= \[\]) {  
const \[requests, setRequests\] \= useState\<FeatureRecord\[\]\>(initialData);  
const \[activeTab, setActiveTab\] \= useState\<FeedbackStatus\>("requested");  
const \[sortBy, setSortBy\] \= useState\<"date" | "votes"\>("votes");  
const \[isPending, startTransition\] \= useTransition();

// 1\. Compute filters instantaneously using standard JavaScript memory matrices  
const filteredRequests \= useMemo(() \=\> {  
return requests  
.filter((item) \=\> item.status \=== activeTab)  
.sort((a, b) \=\> {  
if (sortBy \=== "votes") return b.upvotesCount \- a.upvotesCount;  
return b.createdAt \- a.createdAt;  
});  
}, \[requests, activeTab, sortBy\]);

// 2\. Perform optimistic updates for UI actions  
const upvoteRequest \= async (requestId: string) \=\> {  
// Instantly modify client UI state to make it feel fast  
setRequests((prev) \=\>  
prev.map((item) \=\>  
item.id \=== requestId  
? {  
...item,  
upvotesCount: item.hasUpvoted ? item.upvotesCount \- 1 : item.upvotesCount \+ 1,  
hasUpvoted: \!item.hasUpvoted,  
}  
: item  
)  
);

    startTransition(async () \=\> {
      try {
        await adapter.castVote(requestId);
      } catch (error) {
        // Revert to original dataset state if the network call fails
        const rolledBackData \= await adapter.fetchRequests();
        setRequests(rolledBackData);
      }
    });

};

return {  
roadmapItems: filteredRequests,  
activeTab,  
setActiveTab,  
sortBy,  
setSortBy,  
upvoteRequest,  
isUpdating: isPending,  
};  
}

Use code with caution.
---

🎨 Wiring Up the Visual Layer Across Frontends

Frontend 1: Web & Desktop (apps/web & apps/desktop via Shadcn UI)

Your web applications import the headless state machine and skin it with standard browser components.

tsx  
import React from "react";  
import { useHeadlessRoadmap } from "@repo/feedback/headless";  
import { trpc } from "../utils/trpc"; // Your network route bridge  
import { Button } from "@repo/ui/button"; // Shared Shadcn Button package  
import { Card, CardHeader, CardTitle } from "@repo/ui/card";

export function PublicRoadmapBoard() {  
const utils \= trpc.useUtils();

// Connect the tRPC query engine to your abstract headless adapter layer  
const { data: initialItems \= \[\] } \= trpc.feedback.listAll.useQuery();  
const voteMutation \= trpc.feedback.upvote.useMutation();

const networkAdapter \= {  
fetchRequests: async () \=\> await utils.feedback.listAll.fetch(),  
castVote: async (id: string) \=\> { await voteMutation.mutateAsync({ id }); }  
};

const { roadmapItems, activeTab, setActiveTab, upvoteRequest } \= useHeadlessRoadmap(networkAdapter, initialItems);

return (  
\<div className="space-y-6"\>  
\<div className="flex gap-2 border-b border-border pb-2"\>  
{(\["requested", "planned", "in\_progress", "completed"\] as const).map((tab) \=\> (  
\<Button  
key={tab}  
variant={activeTab \=== tab ? "default" : "ghost"}  
onClick={() \=\> setActiveTab(tab)}  
\>  
{tab.replace("\_", " ")}  
\</Button\>  
))}  
\</div\>

      \<div className="grid gap-4"\>
        {roadmapItems.map((item) \=\> (
          \<Card key={item.id} className="flex justify-between items-center p-4"\>
            \<CardHeader className="p-0"\>
              \<CardTitle className="text-lg font-mono"\>{item.title}\</CardTitle\>
              \<p className="text-sm text-muted-foreground"\>{item.description}\</p\>
            \</CardHeader\>
            \<Button variant={item.hasUpvoted ? "default" : "outline"} onClick={() \=\> upvoteRequest(item.id)}\>
              ▲ {item.upvotesCount}
            \</Button\>
          \</Card\>
        ))}
      \</div\>
    \</div\>

);  
}

Use code with caution.

Frontend 2: Mobile Application (apps/mobile via Uniwind \+ Expo Native)

The mobile screens consume the same hook logic but mount the values directly into native layout containers, bypassing DOM elements.

tsx  
import React from "react";  
import { View, Text, FlatList, TouchableOpacity } from "react-native";  
import { useHeadlessRoadmap } from "@repo/feedback/headless";  
import { trpcNative } from "../utils/trpc-native";

export function MobileFeedbackScreen() {  
const { data: items \= \[\] } \= trpcNative.feedback.listAll.useQuery();  
const mutation \= trpcNative.feedback.upvote.useMutation();

const mobileAdapter \= {  
fetchRequests: async () \=\> items,  
castVote: async (id: string) \=\> { await mutation.mutateAsync({ id }); }  
};

const { roadmapItems, upvoteRequest } \= useHeadlessRoadmap(mobileAdapter, items);

return (  
\<FlatList  
data={roadmapItems}  
keyExtractor={(item) \=\> item.id}  
renderItem={({ item }) \=\> (  
\<View className="flex-row justify-between items-center p-4 border-b border-border bg-card"\>  
\<View className="flex-1 pr-4"\>  
\<Text className="text-base font-bold text-foreground"\>{item.title}\</Text\>  
\<Text className="text-xs text-muted-foreground"\>{item.description}\</Text\>  
\</View\>  
\<TouchableOpacity  
className={\`p-3 rounded border ${item.hasUpvoted ? 'bg-primary border-primary' : 'border-border'}\`}  
onPress={() \=\> upvoteRequest(item.id)}  
\>  
\<Text className="text-center font-bold text-foreground"\>▲ {item.upvotesCount}\</Text\>  
\</TouchableOpacity\>  
\</View\>  
)}  
/\>  
);  
}

Use code with caution.
---

🛡️ Unit Testing via Bun (packages/feedback/src/headless/roadmap.test.ts)

You can test this UI package easily inside your target test parameters. Because the logic is completely decoupled from any browser dependencies or the React Native system, it can be thoroughly tested using bun:test in milliseconds. \[[1](https://www.youtube.com/watch?v=8q8ypSxt9X0)\]

typescript  
import { expect, test, describe, mock } from "bun:test";  
import { useHeadlessRoadmap } from "./use-roadmap";  
import { renderHook, act } from "@testing-library/react"; // Run cleanly via Bun jsdom runtime flags  
import { type FeatureRecord } from "../index";

const mockSampleData: FeatureRecord\[\] \= \[  
{ id: "1", title: "OAuth Login Support", description: "Long description component item", status: "requested", upvotesCount: 5, hasUpvoted: false, createdAt: 1000 }  
\];

describe("Feedback System Verification", () \=\> {  
test("Should execute an optimistic UI vote state jump before returning network confirmations", async () \=\> {  
const mockCastVote \= mock(() \=\> Promise.resolve());  
const mockFetch \= mock(() \=\> Promise.resolve(mockSampleData));

    const adapter \= { fetchRequests: mockFetch, castVote: mockCastVote };

    const { result } \= renderHook(() \=\> useHeadlessRoadmap(adapter, mockSampleData));

    // Confirm starting data counts
    expect(result.current.roadmapItems\[0\].upvotesCount).toBe(5);

    // Trigger action tracking step
    act(() \=\> {
      result.current.upvoteRequest("1");
    });

    // Verify client state updated immediately before network resolution complete
    expect(result.current.roadmapItems\[0\].upvotesCount).toBe(6);
    expect(result.current.roadmapItems\[0\].hasUpvoted).toBe(true);

});

});

Complete, consolidated directory manifest for your **domain-driven** startup monorepo template using Bun and Turborepo.

Every business feature is completely self-contained within its own domain directory, isolating its validation schemas, state machines, and headless UI logic from leaking across platforms.

---

🚀 Applications (/apps)

These are the operational deployment targets for your startup projects. They function as presentational skins and network consumers, keeping all hardcoded business logic out of the view layer.

- apps/marketing: The public-facing website, ecommerce shop, and SEO-optimized blog built using **Next.js 15 + Payload CMS v3**. Storefront uses `@repo/ui` + `@repo/theme`; CMS admin at `/admin`. See [plans/marketing-payload/](./plans/marketing-payload/).
- apps/web: **RozeBud only** — Next.js 15 budget-monolith (product UI, `/api/*`, Mastra). Template default uses `apps/dashboard` instead.
- apps/storybook: Web component catalog for `@repo/ui` + `@repo/theme` (`@repo/storybook`, dev on `:6006`).
- apps/storybook-native: React Native Storybook stub until `@repo/ui-mobile` ships.
- apps/dashboard: The authenticated product shell built using React \+ Vite (template default).
- apps/desktop: The cross-platform desktop application powered by Tauri \+ Vite (sharing the web codebase and design primitives).
- apps/mobile: The iOS and Android mobile applications built with Expo (React Native), using Uniwind (Tailwind CSS) for responsive mobile layouts.
- apps/cli: The developer and administration automation terminal application built using Commander.js.
- apps/api: The high-performance standalone backend application framework built using Hono (or Express) running natively on the Bun runtime. \[[1](https://www.c-sharpcorner.com/article/lesson-2a-creating-the-base-solution-api-project-folder-structure-depende/), [2](https://abp.io/docs/commercial/latest/startup-templates/microservice/applications), [3](https://docs.customer.io/integrations/sdk/expo/quick-start-guide/), [4](https://www.paisanos.io/blog/the-universal-way-one-codebase-all-platforms), [5](https://techcommunity.microsoft.com/blog/appsonazureblog/introducing-azure-container-apps-express/4519150)\]

---

🎨 Cross-Cutting System Packages (/packages)

These internal packages house the global technical drivers, design primitives, and core state machines shared by your applications.

- packages/api: The unified network schema router contract layer (using tRPC or Hono client types) that provides end-to-end type safety from your backend endpoints straight to your frontend view targets. \[[1](https://awslabs.github.io/nx-plugin-for-aws/en/get_started/quick-start/)\]
- packages/theme: The single source of truth for design tokens. It houses the Shadcn Lyra preset configuration parameters, CSS variables, and typography rules utilized by all web, desktop, and mobile bundles. \[[1](https://github.com/Sage-Bionetworks/synapse-web-monorepo)\]
- packages/ui: The desktop and web presentational user interface library housing fully styled Shadcn / Tailwind CSS DOM primitives (\<Button /\>, \<Card /\>).
- packages/ui-mobile: The native mobile presentational library housing cross-platform React Native Reusables styled via Uniwind (\<View /\>, \<Text /\>). \[[1](https://reactnativereusables.com/docs), [2](https://www.callstack.com/blog/react-native-monorepo-with-pnpm-workspaces)\]
- packages/state: The core data management engine housing global, UI-agnostic Zustand stores built with custom storage abstraction switches to support multi-runtime and offline persistent setups.
- packages/utils: The repository for shared pure, framework-agnostic JavaScript and TypeScript utilities and data-formatting helper methods. \[[1](https://tech-insider.org/react-native-tutorial-mobile-app-complete-guide-2026/)\]

---

🧩 Domain-Driven Feature Packages (/packages)

These are modular vertical feature blocks. Each folder is completely encapsulated, housing its own Zod validation definitions, internal subpaths, and headless UI React context wrappers.

- packages/auth: Better Auth — presets, plugin registry, headless session/org features; **HTTP mounted by app** (see Template architecture addendum).
- packages/prisma: Postgres `schema.prisma`, migrations, and Prisma client (`@repo/prisma`) — used when `DATABASE_PROVIDER=postgres` only.
- packages/database: Repository **ports**, adapter switch (`convex` \| `postgres` \| `mongodb`), and **`./headless`** (`useRepositoryQuery`, `useRepositoryMutation`) — no product tables.
- packages/payments: The monetization hub encapsulating your subscription models, product tier definitions, access-control entitlements, and adaptive regional gateway integrations (Paystack, PayFast, and Yoco).
- packages/ai: The unified artificial intelligence framework that maps out system agent prompts and streaming tools, with the flexibility to switch between Mastra AI, LangChain, or Python-driven Pydantic services.
- packages/projections: **RozeBud-sourced** SaaS admin modeling — credit-based P&L, growth timeline, churn, live/hybrid snapshots, marketing economics, recommendations, PDF export, and headless `useProjectionModel`. See [template-extraction-plan.md](./template-extraction-plan.md).
- packages/knowledge-base: **RozeBud-sourced** RAG ingest — PDF/URL pipeline, swappable vector/storage/queue/document-extraction ports, SSE progress, headless KB admin (`useKbSources`, `useKbUpload`). See [template-extraction-plan.md](./template-extraction-plan.md).
- packages/document-extraction: Convert PDF/Markdown/DOCX before chunking — `DOCUMENT_EXTRACTION_PROVIDER` switches `local` (default), `docling` (`docling-sdk` + API key → docling-serve), `mock`. Opt-in Docling Serve; MCP deferred.
- packages/feedback: An embedded tool tracking feature requests, roadmaps, changelogs, and optimistic voting lifecycles (modeled after _Ship by Convex_).
- packages/i18n: The global localization and internationalization dictionary system, complete with a headless language-switching engine.
- packages/mail: The shared messaging transmission module containing driver factories to switch between Resend, Postmark, and Nodemailer.
- packages/notifications: The user alerting center managing in-app activity feeds, user distribution preference models, and automated push notification pathways.
- packages/storage: S3-compatible object storage — `STORAGE_PROVIDER=minio` \| `aws`. **Exclusive switch**; migrate bucket objects before cutover or DB `s3://` paths 404. See [packages/storage/README.md](./packages/storage/README.md).
- packages/logs: Error capture — `LOGS_PROVIDER=sentry` \| `grafana`. **Exclusive** — not both at once. See [packages/logs/README.md](./packages/logs/README.md).
- packages/observability: Facade over `@repo/logs` plus OTel traces and Langfuse AI config (**parallel** with the chosen error backend). Example stacks in [packages/observability/README.md](./packages/observability/README.md).
- packages/audit: Minimal who/what/when audit write API; complements observability for intentional security and compliance events.

---

**Packages/theme**

To build a shared design system that works seamlessly across Web (Next.js/Vite), Desktop (Tauri), and Mobile (Expo \+ Uniwind), your packages/theme package must translate your design parameters—specifically the sharp, square Shadcn Lyra preset \[source: 1.2.5\]—into formats native to each platform.

The Lyra style requires a zero-radius bounding box (\--radius: 0rem or radius: 0px) and relies on monospace or strict technical font hierarchies \[source: 1.2.5\].

The following implementation details the files, cross-platform configuration token maps, and an executable compilation utility inside packages/theme to automate this setup.

---

🏛️ The packages/theme Package Layout

text  
packages/theme/  
├── package.json  
├── src/  
│ ├── types/ \# ThemePreset, FontStack, NativeFontLoader  
│ ├── fonts/ \# fontStacks registry + stacks/*.ts  
│ ├── presets/ \# lyra.ts, vega.ts, … (colors + radius)  
│ ├── index.ts \# Public exports  
│ └── active-preset.json  
└── scripts/  
└── compile-theme.ts \# Bun compilation script running on build

Use code with caution.
---

Step-by-Step Implementation

1\. Setup the Theme Manifest Entry (packages/theme/package.json)

Declare a native compilation entry step using Bun to allow caching optimizations inside your global Turborepo workflows.

json  
{  
"name": "@repo/theme",  
"version": "1.0.0",  
"private": true,  
"main": "./dist/index.js",  
"types": "./dist/index.d.ts",  
"scripts": {  
"build": "bun run ./scripts/compile-theme.ts"  
},  
"dependencies": {  
"color-string": "^2.0.0"  
}  
}

Use code with caution.

2\. Define the Lyra preset (`src/presets/lyra.ts` + `fontStacks`)

Presets hold colors and radius; typography comes from `src/fonts/` via `fontStacks`. This maps variables for browser CSS and layout dimensions for React Native objects \[source: 1.2.7\]. \[[1](https://github.com/shadcn-ui/ui/discussions/10042)\]

typescript  
// packages/theme/src/presets/lyra.ts

import { fontStacks } from "../fonts";

export const lyraThemePreset \= {  
name: "lyra",  
// Lyra signature: Completely square, zero border corners \[source: 1.2.5\]  
radius: {  
none: 0,  
sm: 0,  
md: 0,  
lg: 0,  
xl: 0  
},  
fonts: fontStacks.outfit,  
// Strict, tactical color sets matching HSL formats \[source: 1.2.3, 1.2.7\]  
colors: {  
light: {  
background: "0 0% 100%",  
foreground: "240 10% 3.9%",  
card: "0 0% 100%",  
"card-foreground": "240 10% 3.9%",  
primary: "240 5.9% 10%",  
"primary-foreground": "0 0% 98%",  
border: "240 5.9% 90%",  
input: "240 5.9% 90%",  
ring: "240 5.9% 10%"  
},  
dark: {  
background: "240 10% 3.9%",  
foreground: "0 0% 98%",  
card: "240 10% 3.9%",  
"card-foreground": "0 0% 98%",  
primary: "0 0% 98%",  
"primary-foreground": "240 5.9% 10%",  
border: "240 3.7% 15.9%",  
input: "240 3.7% 15.9%",  
ring: "240 4.9% 83.9%"  
}  
}  
};

Use code with caution.

3\. Create the Compilation Mapper Script (scripts/compile-theme.ts)

This script executes automatically during bun run build. It generates a global CSS stylesheet for Web, Desktop, and Next.js applications, alongside a clean configuration JSON file for your Expo Mobile application. \[[1](https://dev.to/devrizvy/-enforcing-code-quality-on-every-commit-husky-biome-in-a-nodejstypescript-project-19hd), [2](https://egghead.io/lessons/next-js-create-a-next-js-app-from-scratch-with-create-next-app), [3](https://medium.com/@kgkrool/best-practices-for-managing-environment-variables-in-expo-using-app-config-js-cfad129a5be0)\]

typescript  
// packages/theme/scripts/compile-theme.ts  
import { writeFileSync, mkdirSync } from "fs";  
import { join } from "path";  
import { resolveThemePreset } from "../src/presets";

const DIST\_DIR \= join(\_\_dirname, "../dist");  
mkdirSync(DIST\_DIR, { recursive: true });

// Helper to transform raw HSL variable strings into clear hex values for native layouts  
function hslToHex(hslString: string): string {  
const \[h, s, l\] \= hslString.replace(/%/g, "").split(" ").map(Number);  
const sPct \= s / 100;  
const lPct \= l / 100;  
const c \= (1 \- Math.abs(2 \* lPct \- 1)) \* sPct;  
const x \= c \* (1 \- Math.abs(((h / 60\) % 2\) \- 1));  
const m \= lPct \- c / 2;  
let r \= 0, g \= 0, b \= 0;

if (0 \<= h && h \< 60\) { r \= c; g \= x; b \= 0; }  
else if (60 \<= h && h \< 120\) { r \= x; g \= c; b \= 0; }  
else if (120 \<= h && h \< 180\) { r \= 0; g \= c; b \= x; }  
else if (180 \<= h && h \< 240\) { r \= 0; g \= x; b \= c; }  
else if (240 \<= h && h \< 300\) { r \= x; g \= 0; b \= c; }  
else if (300 \<= h && h \< 360\) { r \= c; g \= 0; b \= x; }

const toHex \= (val: number) \=\> Math.round((val \+ m) \* 255).toString(16).padStart(2, "0");  
return \`\#${toHex(r)}${toHex(g)}${toHex(b)}\`;  
}

// 1\. Generate Web Stylesheet variables \[source: 1.2.3, 1.2.7\]  
let cssOutput \= \`/\* ⚠️ Automated Generation via compile-theme.ts \- Modifications will be overridden \*/\\n\\n:root {\\n\`;  
Object.entries(lyraThemePreset.colors.light).forEach((\[key, val\]) \=\> {  
cssOutput \+= \` \--${key}: ${val};\\n\`;  
});  
cssOutput \+= \` \--radius: ${lyraThemePreset.radius.md}rem;\\n}\\n\\n.dark {\\n\`;  
Object.entries(lyraThemePreset.colors.dark).forEach((\[key, val\]) \=\> {  
cssOutput \+= \` \--${key}: ${val};\\n\`;  
});  
cssOutput \+= \` \--radius: ${lyraThemePreset.radius.md}rem;\\n}\\n\`;

writeFileSync(join(DIST\_DIR, "vars.css"), cssOutput);

// 2\. Generate Mobile JSON Token Map for Uniwind Styles  
const mobileTokens \= {  
name: lyraThemePreset.name,  
radius: lyraThemePreset.radius,  
fonts: lyraThemePreset.fonts,  
colors: {  
light: Object.fromEntries(Object.entries(lyraThemePreset.colors.light).map((\[k, v\]) \=\> \[k, hslToHex(v)\])),  
dark: Object.fromEntries(Object.entries(lyraThemePreset.colors.dark).map((\[k, v\]) \=\> \[k, hslToHex(v)\]))  
}  
};

writeFileSync(join(DIST\_DIR, "tokens-mobile.json"), JSON.stringify(mobileTokens, null, 2));

// 3\. Generate TypeScript Export Definitions  
const tsOutput \= \`  
export const themePreset \= ${JSON.stringify(lyraThemePreset, null, 2)};  
export type ThemePresetType \= typeof themePreset;  
\`;  
writeFileSync(join(DIST\_DIR, "index.js"), \`export const themePreset \= ${JSON.stringify(lyraThemePreset)};\`);  
writeFileSync(join(DIST\_DIR, "index.d.ts"), tsOutput);

console.log("✅ Custom Lyra structural configuration mappings generated successfully.");

Use code with caution.
---

🔗 Connecting Config Mappings Across Target Apps

Run the build step inside your monorepo root workspace to populate your distribution assets:

bash  
bun run \--filter=@repo/theme build

Use code with caution.

Application Destination A: Web, Desktop, & Marketing (tailwind.config.js)

Your React \+ Vite dashboard (apps/web), Next.js marketing application, and Tauri client use this configuration to consume your global CSS values instantly \[source: 1.2.3\]:

javascript  
// apps/web/tailwind.config.js  
const { themePreset } \= require("@repo/theme");

/\*\* @type {import('tailwindcss').Config} \*/  
module.exports \= {  
content: \["./src/\*\*/\*.{ts,tsx}", "../../packages/ui/src/\*\*/\*.{ts,tsx}"\],  
theme: {  
extend: {  
fontFamily: {  
sans: themePreset.fonts.sans,  
mono: themePreset.fonts.mono,  
},  
colors: {  
// Tie theme names to your exported tokens \[source: 1.2.3\]  
border: "hsl(var(--border))",  
background: "hsl(var(--background))",  
foreground: "hsl(var(--foreground))",  
primary: {  
DEFAULT: "hsl(var(--primary))",  
foreground: "hsl(var(--primary-foreground))",  
},  
},  
borderRadius: {  
lg: "var(--radius)",  
md: "calc(var(--radius) \- 2px)",  
sm: "calc(var(--radius) \- 4px)",  
},  
},  
},  
plugins: \[require("tailwindcss-animate")\],  
}

Use code with caution.

Make sure you import the compiled CSS rules directly inside your root apps/web/src/main.tsx layout boundary index file \[source: 1.2.3\]:

typescript  
import "@repo/theme/dist/vars.css"; // Injects your Lyra design tokens instantly

Use code with caution.

Application Destination B: Mobile Application (apps/mobile/tailwind.config.js)

Because React Native lacks a browser DOM engine, it cannot process native hsl(var(--primary)) CSS instructions. Instead, your Uniwind config maps color objects directly from your compiled JSON token map \[source: 1\]:

javascript  
// apps/mobile/tailwind.config.js  
const tokens \= require("@repo/theme/dist/tokens-mobile.json");

/\*\* @type {import('tailwindcss').Config} \*/  
module.exports \= {  
content: \["./src/\*\*/\*.{ts,tsx}", "../../packages/ui-mobile/src/\*\*/\*.{ts,tsx}"\],  
theme: {  
extend: {  
fontFamily: {  
sans: tokens.fonts.sans,  
mono: tokens.fonts.mono,  
},  
colors: {  
// Mobile fallback routes map directly to parsed hex values instead of CSS variables  
background: tokens.colors.light.background,  
foreground: tokens.colors.light.foreground,  
primary: tokens.colors.light.primary,  
border: tokens.colors.light.border,  
card: tokens.colors.light.card,  
},  
borderRadius: {  
// Enforce sharp, square corners across native components \[source: 1.2.5\]  
none: tokens.radius.none,  
sm: tokens.radius.sm,  
md: tokens.radius.md,  
lg: tokens.radius.lg,  
}  
},  
},  
plugins: \[\],

}

**Complete TypeScript Configuration Paths Architecture for your domain-driven monorepo.**

To ensure fast development speeds and perfect autocompletion across Vite, Next.js, Expo (Metro), and Tauri, we will use a Base Inheritance Strategy. You define your core project path rules exactly once in a shared base file, and individual applications inherit and extend them safely.

---

🏛️ The TypeScript Configuration Map

text  
├── tsconfig.json \# Root Orchestrator (Coordinates workspace checks)  
└── packages/  
└── tsconfig/ \# Centralized Configurations Storage Repo  
├── package.json  
├── base.json \# Global TypeScript compiler rules  
├── web.json \# Special presets for Vite, Next.js, & Tauri  
└── mobile.json \# Special presets for React Native & Expo

Use code with caution.
---

Step-by-Step Implementation

1\. Define the Workspace Config Manifest (packages/tsconfig/package.json)

This package registers your configuration maps inside the Bun workspace ecosystem so they can be referenced easily by other apps.

json  
{  
"name": "@repo/tsconfig",  
"version": "1.0.0",  
"private": true,  
"exports": {  
"./base.json": "./base.json",  
"./web.json": "./web.json",  
"./mobile.json": "./mobile.json"  
}  
}

Use code with caution.

2\. Create the Pure Base Rules (packages/tsconfig/base.json)

This houses your default TypeScript configurations. It forces strict type-safety rules and enables clean module mapping resolutions.

json  
{  
"$schema": "https://schemastore.org",  
"compilerOptions": {  
"target": "ES2022",  
"lib": \["ES2022"\],  
"module": "ESNext",  
"moduleResolution": "bundler",  
"strict": true,  
"esModuleInterop": true,  
"skipLibCheck": true,  
"forceConsistentCasingInFileNames": true,  
"resolveJsonModule": true,  
"isolatedModules": true  
}  
}

Use code with caution.

3\. Create the Web-Target Presets (packages/tsconfig/web.json)

This extends the base settings with DOM and browser-specific type definitions required by Next.js, Vite, and Tauri.

json  
{  
"extends": "./base.json",  
"compilerOptions": {  
"lib": \["DOM", "DOM.Iterable", "ES2022"\],  
"allowJs": true,  
"noEmit": true,  
"jsx": "react-jsx"  
}  
}

Use code with caution.

4\. Create the Mobile-Target Presets (packages/tsconfig/mobile.json)

This strips out browser DOM definitions to align perfectly with Expo and React Native's compilation environments.

json  
{  
"extends": "./base.json",  
"compilerOptions": {  
"jsx": "react-jsx",  
"allowSyntheticDefaultImports": true,  
"moduleResolution": "node"  
}  
}

Use code with caution.
---

🔗 Consuming Configurations Across Packages and Apps

Application 1: Web Dashboard (apps/web/tsconfig.json)

Your React \+ Vite application inherits from your shared @repo/tsconfig/web.json preset and defines explicit paths to map your shared internal domain packages seamlessly.

json  
{  
"extends": "@repo/tsconfig/web.json",  
"include": \["src/\*\*/\*"\],  
"compilerOptions": {  
"baseUrl": ".",  
"paths": {  
"@/\*": \["./src/\*"\],

      // Explicit mapping for your shared feature domains
      "@repo/auth": \["../../packages/auth/src/index.ts"\],
      "@repo/auth/headless": \["../../packages/auth/src/headless/index.ts"\],

      "@repo/payments": \["../../packages/payments/src/index.ts"\],
      "@repo/payments/headless": \["../../packages/payments/src/headless/index.ts"\],

      "@repo/projections": \["../../packages/projections/src/index.ts"\],
      "@repo/projections/headless": \["../../packages/projections/src/headless/index.ts"\],

      "@repo/knowledge-base": \["../../packages/knowledge-base/src/index.ts"\],
      "@repo/knowledge-base/headless": \["../../packages/knowledge-base/src/headless/index.ts"\],
      "@repo/knowledge-base/vectors": \["../../packages/knowledge-base/src/vectors/index.ts"\],

      // Shared core system packages
      "@repo/ui": \["../../packages/ui/src/index.ts"\],
      "@repo/state": \["../../packages/state/src/index.ts"\],
      "@repo/theme": \["../../packages/theme/src/index.ts"\],
      "@repo/utils": \["../../packages/utils/src/index.ts"\]
    }

}  
}

Use code with caution.

Application 2: Mobile Application (apps/mobile/tsconfig.json)

Your Expo mobile client inherits your mobile configuration preset, matching your shared components to the native design library (@repo/ui-mobile).

json  
{  
"extends": "@repo/tsconfig/mobile.json",  
"include": \["src/\*\*/\*", "babel.config.js", "metro.config.js"\],  
"compilerOptions": {  
"baseUrl": ".",  
"paths": {  
"\~/\*": \["./src/\*"\],

      // Core native mobile UI package
      "@repo/ui-mobile": \["../../packages/ui-mobile/src/index.ts"\],

      // Headless domain packages map identically to your web setup
      "@repo/auth": \["../../packages/auth/src/index.ts"\],
      "@repo/auth/headless": \["../../packages/auth/src/headless/index.ts"\],

      "@repo/payments": \["../../packages/payments/src/index.ts"\],
      "@repo/payments/headless": \["../../packages/payments/src/headless/index.ts"\],

      "@repo/state": \["../../packages/state/src/index.ts"\],
      "@repo/theme": \["../../packages/theme/src/index.ts"\],
      "@repo/utils": \["../../packages/utils/src/index.ts"\]
    }

}  
}

Use code with caution.

Shared Domain Package: Payments (packages/payments/tsconfig.json)

Your domain feature packages inherit the base configuration directly. If they depend on sibling modules (like @repo/database), they register the path explicitly to ensure immediate compilation feedback.

json  
{  
"extends": "@repo/tsconfig/base.json",  
"include": \["src/\*\*/\*"\],  
"compilerOptions": {  
"baseUrl": ".",  
"paths": {  
"@repo/database": \["../database/src/index.ts"\],  
"@repo/utils": \["../utils/src/index.ts"\]  
}  
}  
}

Use code with caution.
---

🏁 Global Workspace Quality Gate (/tsconfig.json)

To enable your global editor workspace to run type checks across all applications simultaneously using a single terminal command, set up this reference map inside your root directory's tsconfig.json:

json  
{  
"compilerOptions": {  
"baseUrl": ".",  
"paths": {  
"@repo/auth": \["packages/auth/src/index.ts"\],  
"@repo/payments": \["packages/payments/src/index.ts"\],  
"@repo/projections": \["packages/projections/src/index.ts"\],  
"@repo/knowledge-base": \["packages/knowledge-base/src/index.ts"\],  
"@repo/ui": \["packages/ui/src/index.ts"\],  
"@repo/ui-mobile": \["packages/ui-mobile/src/index.ts"\],  
"@repo/state": \["packages/state/src/index.ts"\],  
"@repo/theme": \["packages/theme/src/index.ts"\],  
"@repo/utils": \["packages/utils/src/index.ts"\]  
}  
},  
"exclude": \["\*\*/node\_modules", "\*\*/dist", "\*\*/.next"\]  
}

Use code with caution.

Add this unified type-verification script directly to your root package.json to allow Turborepo to execute workspace-wide checks instantly:

json  
{  
"scripts": {  
"typecheck": "turbo run typecheck"  
}  
}

Use code with caution.

_(Make sure each sub-project's package.json maps "typecheck": "tsc \--noEmit" so Turborepo can find and execute the local task)._

---

Why this Configuration is Ideal for Your Architecture

1. Zero Duplicate Code: If you ever need to change a global typescript setting (like updating the base target parameters to ES2024), you do it once inside packages/tsconfig/base.json and every app inherits the update instantly.
2. Instant Editor Navigation: When working inside your Vite dashboard or Expo files, pressing CMD+Click (or Ctrl+Click) on a package import like @repo/auth/headless takes you straight to the raw source file rather than a compiled distribution asset, providing an exceptional local development experience.

**CURSOR RULES**

Complete, high-density .cursorrules system file for your domain-driven monorepo template.

This file is explicitly structured to act as an automated architectural gatekeeper. It forces any AI coding assistant (like Cursor or Copilot) to adhere strictly to your boundaries, prevent illegal imports, enforce Bun/Turborepo conventions, protect the Shadcn Lyra preset, and sustain your Target Testing Pyramid automatically.

Save this exact text as .cursorrules in the absolute root directory of your project:

markdown  
\# 🏛️ Domain-Driven Architecture (.cursorrules)

You are an expert AI software engineer operating inside a high-performance startup monorepo template powered by \*\*Bun\*\*, \*\*Turborepo\*\*, and \*\*TypeScript\*\*. Always adhere strictly to the constraints, boundary zones, and conventions outlined below.

\---

\#\# 1\. 🗂️ Workspace Architecture & Directory Rules  
The repository is split into two primary operational root directories:  
\* \`/apps\`: Presentational targets and network consumers only. No direct database or gateway infrastructure.  
\* \`/packages\`: Modular, self-contained business feature domains and cross-cutting utility system packages.

\#\#\# 🚫 The Golden Rules of Package Encapsulation  
1\. \*\*NO "Dumpster Packages"\*\*: Centralized structural repositories like \`packages/types\` or \`packages/schema\` are discouraged for \*\*feature-specific\*\* definitions. Co-locate domain Zod schemas in feature packages (\`packages/auth/src/schema.ts\`, \`packages/projections\`, \`packages/knowledge-base\`).  
\*\*Hybrid exception (RozeBud template)\*\*: \`@repo/schemas\` and \`@repo/types\` may hold cross-cutting API contracts shared by web, mobile, and route handlers. Feature schemas must still live in domain packages when extracted.  
2\. \*\*Strict Boundary Separation\*\*: Applications inside \`/apps\` are forbidden from importing directly from \`packages/database\` server adapters, \`packages/prisma\`, raw \`@prisma/client\`, or \`convex/\*\`. Frontends use \`@repo/<product>/headless\` or \`@repo/database/headless\` — never \`convex/react\`.  
3\. \*\*Product vs platform domains\*\*: Platform packages (\`@repo/*\`) must never import product packages (\`@<product>/core\`). Scaffold with \`scaffold:product\`; do not copy \`trampit-core\` into other products.  
4\. \*\*Cross-Platform UI Segregation\*\*:  
\* \`packages/ui\` houses web/desktop-compatible \*\*Shadcn\*\* layout elements strictly bounded by DOM elements (\`div\`, \`button\`).  
\* \`packages/ui-mobile\` houses native \*\*React Native Reusables\*\* components using \*\*Uniwind\*\* structures (\`View\`, \`Text\`). Never mix these environments.

\---

\#\# 2\. 🔀 Subpath Entrypoints & Module Consumption  
Domain features bundle their business rules alongside their presentational logic via clear \`package.json\` subpath exports. When generating imports inside applications, respect the specific path tokens:

\* \`@repo/auth\` / \`@repo/payments\` / \`@repo/projections\` / \`@repo/knowledge-base\`: Imports the raw, pure JavaScript/TypeScript engines (Safe for Node runtimes, server operations, Hono API routes, and CLI apps).  
\* \`@repo/\[domain\]/headless\`: Imports framework hooks, React contexts, and state drivers for your frontends (e.g., \`import { useHeadlessCheckout } from "@repo/payments/headless"\`).

\---

\#\# 3\. 🎨 Design Token Enforcement (Shadcn Lyra Preset)  
The template relies on a strict interpretation of the \*\*Shadcn Lyra Design System\*\*:  
\* \*\*Square Borders Rule\*\*: All generated UI components must enforce a completely flat, sharp structural layout. Set \`radius: 0px\`, \`borderRadius: "none"\`, or \`--radius: 0rem\` unless explicitly instructed otherwise.  
\* \*\*Typography Rule\*\*: Use clean technical typography mappings (\`font-sans\` for interfaces, \`font-mono\` for metrics data, layouts, and tracking analytics panels).  
\* \*\*Color Ingestion\*\*: Web views must ingest variables dynamically via HSL bindings (\`hsl(var(--background))\`). Native mobile views must map colors straight from the compiled utility file \`@repo/theme/dist/tokens-mobile.json\`.

\---

\#\# 4\. ⚙️ Package-Specific Provider Ecosystems  
Always leverage the localized environment orchestrator patterns when editing or expanding shared features:  
\* \`packages/prisma\`: Postgres schema and client only. Not installed when \`DATABASE\_PROVIDER=convex\`.  
\* \`packages/database\`: Repository ports + \`DATABASE\_PROVIDER\` switch + \`./headless\` data hooks. Defaults to \*\*Convex\*\* for template MVP; \*\*Postgres\*\* via \`@repo/prisma\` + \`apps/api\` when scaled.  
\* \`packages/<product>-core\`: Product-specific tables and business rules (scaffolded per fork). Platform packages must never import product packages.  
\* \`packages/payments\`: Abstracts subscription mechanics and isolates regional payment configurations for \*\*Paystack\*\* (default), \*\*PayFast\*\*, and \*\*Yoco\*\*.  
\* \`packages/knowledge-base\`: Abstracts RAG ingest and retrieval; \`VECTOR\_PROVIDER\` switches pgvector, Astra, Pinecone, etc.; reuses \`@repo/storage\` for document blobs and \`@repo/document-extraction\` for file → text conversion.  
\* \`packages/document-extraction\`: Provider switch \`DOCUMENT\_EXTRACTION\_PROVIDER\` (\`local\` default, \`docling\` via docling-sdk + API key, \`mock\`).  
\* \`packages/ai\`: Employs a framework-agnostic handler targeting \*\*Mastra AI\*\* out of the box, with built-in hooks to stream or fetch over HTTP from Python-driven Pydantic services if requested.  
\* \`packages/storage\`: \`STORAGE_PROVIDER\` switches \*\*MinIO\*\* (default) or \*\*AWS S3\*\*. Exclusive — \*\*migrate buckets before cutover\*\* or stored \`s3://\` paths break.  
\* \`packages/logs\`: Error/log provider switch — \*\*Sentry\*\* (default) or \*\*Grafana Loki\*\* via \`LOGS_PROVIDER\`. \*\*Exclusive\*\* — cannot send to both simultaneously.  
\* \`packages/observability\`: Facade re-exporting \`@repo/logs\` plus OTel (\`OBSERVABILITY_TRACES=otel\`) and Langfuse (\`OBSERVABILITY_AI=langfuse\`). Traces and AI stack \*\*in parallel\*\* with the chosen error backend.  
\* \`packages/audit\`: Who/what/when audit writes; forward critical events to observability when needed.

\---

\#\# ⚡ 5\. Environmental Validation (\`@t3-oss/env-core\`)  
Never read unvalidated environment keys directly via raw globals (\`process.env.SECRET\`).  
\* Always route configuration validations through the package's local \`env.ts\` schema parsing block powered by \`@t3-oss/env-core\`.  
\* Ensure that provider-dependent validation refinements are strictly handled (e.g., if \`STORAGE\_PROVIDER \=== "s3"\`, raise an absolute initialization failure immediately if \`STORAGE\_S3\_REGION\` is missing).

\---

\#\# 🧪 6\. Target Testing Pyramid Implementation  
When asked to write automated scripts or tests for additions or modifications, enforce the tooling stack based on the layer of the pyramid:

Use code with caution.

▲

╱ ╲ E2E: Playwright (Critical journeys, write on explicit request only)

╱ ╲ Component: Vitest \+ React Testing Library \+ MSW \+ jsdom

╱ ╲ Unit / Integration: bun:test (Default-on for all schemas/API routes)

╱\_\_\_\_\_\_\_╲

1\. \*\*Unit & Integration (\~70%)\*\*: Write using \*\*\`bun:test\`\*\* by default for every single new route handler, server execution pipeline, helper macro, and Zod validation parsing scheme. Avoid heavy browser environments here.  
2\. \*\*Component Tracking (\~20%)\*\*: Write using \*\*Vitest\*\* paired with \*\*React Testing Library\*\* and \*\*MSW\*\* inside \`jsdom\` testing configurations for non-trivial interactive interface flows.

3\. \*\*E2E (\~10%)\*\*: Playwright on explicit request only. When \`DATABASE\_PROVIDER=postgres\`, use a dedicated \`*\_test\` logical database — see \`docs/testing/e2e-test-database.md\` and blueprint § E2E database isolation.

\---

\#\# 🛠️ 7\. Coding Execution Directives  
\* \*\*Package Manager\*\*: Always use \*\*Bun\*\* commands (\`bun install\`, \`bun test\`, \`bun run\`). Do not generate \`package-lock.json\` or \`pnpm-lock.yaml\` files.  
\* \*\*Code Quality\*\*: Write explicit, clean TypeScript. Do not suppress typing constraints with \`any\` unless bypassing environmental compilation limitations (like React Native symlink detection hooks).  
\* \*\*Short Sentences\*\*: When explaining code modifications, prioritize short, punchy statements. Maximize information density by stripping out fluffy conversational introductory statements.

How to use this effectively

Once you save this file to your repository root, your AI tools will immediately read these boundaries before generating any files. If you ask it to "create a user profile form screen," it will look at the layout rules and automatically build a sharp, border-radius-free form, place the data verification schema inside a domain-driven folder instead of a global dumpster folder, use bun:test for checking the validation fields, and write a client hook that communicates strictly through your type-safe @repo/api network client layer.

**Optimized GitHub Actions CI/CD workflow for your Bun and Turborepo workspace.**

This workflow uses Bun’s official runner to install dependencies instantly, respects your Target Testing Pyramid, runs lint verification for your ESLint structural boundaries, checks your global TypeScript configurations, and executes tests concurrently with automatic caching \[source: 1\].

Save this file as .github/workflows/ci.yml in your repository:

yaml

\# .github/workflows/ci.yml

name: Comprehensive Workspace Quality Pipeline

on:

push:

    branches: \[main, develop\]

pull\_request:

    branches: \[main, develop\]

\# Automatically cancel outdated, redundant workflow runs if a developer pushes new commits quickly

concurrency:

group: ${{ github.workflow }}-${{ github.ref }}

cancel-in-progress: true

jobs:

validate-and-test:

    name: Lint, Typecheck & Test Suite Execution

    runs-on: ubuntu-latest

    steps:

      \- name: Checkout Source Code

        uses: actions/checkout@v4

        with:

          fetch-depth: 2 \# Required by Turborepo to accurately calculate diff hashes

      \- name: Setup Bun Execution Engine

        uses: oven-sh/setup-bun@v2

        with:

          bun-version: latest

      \# Utilizes native GitHub actions caching for lightning-fast subsequent runs

      \- name: Restore Global Dependency Cache

        uses: actions/cache@v4

        with:

          path: \~/.bun/install/cache

          key: ${{ runner.os }}-bun-${{ hashFiles('\*\*/bun.lockb', '\*\*/package.json') }}

          restore-keys: |

            ${{ runner.os }}-bun-

      \- name: Install Workspace Dependencies

        run: bun install \--frozen-lockfile

      \# Enforces your package isolation rules and structural ESLint boundaries

      \- name: Execute Workspace Linters

        run: bun run lint

      \# Verifies the Base Inheritance Strategy cross-platform TypeScript paths

      \- name: Verify TypeScript Configurations

        run: bun run typecheck

      \# Pre-compiles dependencies (like @repo/theme) so tests fetch valid outputs

      \- name: Execute Workspace Build Compilation

        run: bun run build

        env:

          SKIP\_ENV\_VALIDATION: "true" \# Bypasses t3-oss strict checks during static assembly

      \# Layer 1: Unit & Integration Layer (\~70% weight) via Bun's fast internal runner

      \- name: Execute Unit and Integration Test Layer

        run: bun run test:unit

      \# Layer 2: Component Verification Layer (\~20% weight) via Vitest & jsdom environments

      \- name: Execute Interactive Component Tests

        run: bun x turbo run test:component \--concurrency=100%

        env:

          SKIP\_ENV\_VALIDATION: "true"

Use code with caution.

Why this Workflow fits your Architecture

1. Bun Native Caching Integration: By targeting the global \~/.bun/install/cache directory, your dependencies setup step drops from minutes to single-digit seconds after the first initialization pass.
2. Turborepo Diff Hashing Strategy: By passing fetch-depth: 2, Turborepo can trace precisely what file altered inside your domain packages (packages/projections, packages/payments). If a push only updates code inside your billing folder, the CI automatically skips building or running tests for your AI agent modules, saving massive cloud runner runtime credits.
3. Environment Isolation Guard: Setting SKIP\_ENV\_VALIDATION: "true" explicitly overrides @t3-oss/env-core compilation crashes during the CI check. This lets the runner safely verify type shapes and bundle outputs without requiring you to expose sensitive production database connection pool addresses or third-party Paystack API credentials inside your public GitHub Actions secret repository panel.

We have now finalized your domain architecture, package schemas, path structures, configuration compilers, and system rules

**Docker Compose Blueprint**

Docker Compose Blueprint spins up a complete, local production-parity environment for your startup template in one command. It provisions a PostgreSQL instance pre-packaged with pgvector, a MinIO server to mock AWS S3 completely offline, and your local Hono Server API container. \[[1](https://serversideup.net/open-source/spin/docs/development-environment/starting-up-your-development-environment), [2](https://medium.com/@jensenbox/your-local-dev-environment-is-a-product-treat-it-like-one-0666eaeed7a8), [3](https://dev.to/vmesel/deploy-your-own-chatgpt-in-5-minutes-5d41)\]

Save this file as docker-compose.yml in the absolute root directory of your monorepo: \[[1](https://github.com/Joel-hanson/joel-hanson.github.io/blob/main/content/posts/08-setting-up-a-kafka-cluster-without-zookeeper-using-docker.md)\]

yaml

\# docker-compose.yml

name: startup-template-dev-env

services:

\# 🏢 Relational Database Engine Layer

postgres:

    image: pgvector/pgvector:pg16 \# Official Postgres image injected with pgvector natively

    container\_name: local\_postgres\_engine

    environment:

      POSTGRES\_USER: dev\_user

      POSTGRES\_PASSWORD: dev\_password\_123

      POSTGRES\_DB: main\_monorepo\_db

    ports:

      \- "5432:5432"

    volumes:

      \- postgres\_persistent\_data:/var/lib/postgresql/data

    healthcheck:

      test: \["CMD-SHELL", "pg\_isready \-U dev\_user \-d main\_monorepo\_db"\]

      interval: 5s

      timeout: 5s

      retries: 5

\# 🪣 Object Storage Infrastructure Layer (AWS S3 Alternative)

minio:

    image: minio/minio:latest

    container\_name: local\_minio\_storage

    command: server /data \--console-address ":9001"

    ports:

      \- "9000:9000" \# S3 API operations pathway

      \- "9001:9001" \# Web GUI dashboard dashboard

    environment:

      MINIO\_ROOT\_USER: minio\_admin\_user

      MINIO\_ROOT\_PASSWORD: minio\_secure\_password\_123

    volumes:

      \- minio\_persistent\_data:/data

    healthcheck:

      test: \["CMD", "curl", "-f", "http://localhost:9000/minio/health/live"\]

      interval: 5s

      timeout: 5s

      retries: 5

\# ⚙️ Automated Infrastructure Seeding Step (Buckets provisioner)

minio-init:

    image: minio/mc:latest

    container\_name: local\_minio\_provisioner

    depends\_on:

      minio:

        condition: service\_healthy

    entrypoint: \>

      /bin/sh \-c "

      /usr/bin/mc alias set local\_s3 http://minio:9000 minio\_admin\_user minio\_secure\_password\_123;

      /usr/bin/mc mb \--ignore-existing local\_s3/dev-uploads-bucket;

      /usr/bin/mc policy set public local\_s3/dev-uploads-bucket;

      exit 0;

      "

\# 🧠 Central Application API Routing Framework (Hono Instance)

api:

    build:

      context: .

      dockerfile: ./apps/api/Dockerfile \# Bun native target dockerfile mapping

    container\_name: local\_hono\_api\_server

    restart: always

    ports:

      \- "8000:8000"

    depends\_on:

      postgres:

        condition: service\_healthy

      minio:

        condition: service\_healthy

    environment:

      \# Provider Toggles (The Environment Core Strategy)

      DATABASE\_PROVIDER: postgres

      STORAGE\_PROVIDER: minio

      AI\_PROVIDER: mastra

      \# Connection Configuration Infrastructure

      DATABASE\_URL: postgresql://dev\_user:dev\_password\_123@postgres:5432/main\_monorepo\_db

      STORAGE\_MINIO\_ENDPOINT: minio

      STORAGE\_MINIO\_PORT: "9000"

      STORAGE\_MINIO\_SSL: "false"

      STORAGE\_MINIO\_ACCESS\_KEY: minio\_admin\_user

      STORAGE\_MINIO\_SECRET\_KEY: minio\_secure\_password\_123

      STORAGE\_MINIO\_PUBLIC\_URL: http://localhost:9000



      \# Mock Authentication Parameters

      PAYSTACK\_SECRET\_KEY: sk\_test\_mock\_paystack\_key\_here

      NEXT\_PUBLIC\_AUTH\_URL: http://localhost:8000/auth

volumes:

postgres\_persistent\_data:

    driver: local

minio\_persistent\_data:

    driver: local

Use code with caution.

---

📦 The Associated Bun Dockerfile (/apps/api/Dockerfile) \[[1](https://blog.devops.dev/fastapi-redis-docker-compose-integration-246b1dc97c97)\]

To run your Hono application using Bun inside the API container container, create this file at /apps/api/Dockerfile. It copies your workspace configurations, filters for the backend dependencies, and boots the process quickly: \[[1](https://documentation.ubuntu.com/multipass/latest/how-to-guides/manage-instances/use-the-docker-blueprint/)\]

dockerfile

\# /apps/api/Dockerfile

FROM oven-sh/setup-bun:latest AS base

WORKDIR /usr/src/app

\# Copy root monorepo files to assemble lock structures correctly

COPY package.json bun.lockb turbo.json ./

COPY packages/ ./packages/

COPY apps/api/ ./apps/api/

\# Install dependencies filtering exclusively for the Hono backend app tree

RUN bun install \--frozen-lockfile

\# Expose target Hono network runtime execution port

EXPOSE 8000

WORKDIR /usr/src/app/apps/api

\# Run local startup step

CMD \["bun", "run", "src/index.ts"\]

Use code with caution.

---

🚀 Developer Onboarding Operational Workflow

When a new engineer joins your startup or you want to start building a feature using your template, your local workflow looks like this:

1\. Spin up the Core Infrastructure \[[1](https://appscrip.com/blog/how-to-build-a-super-app/)\]

Run this command at the root of the workspace. It will download the binaries, start Postgres, launch MinIO, create the bucket parameters automatically, and hook up your API server instance: \[[1](https://hummingbot.org/hummingbot-api/quickstart/), [2](https://www.shapeblue.com/hosting-a-static-website-using-cloudstack-and-minio/)\]

bash

docker compose up \-d

Use code with caution.

2\. Synchronize Your Local Database Structure

Because you are using Prisma, push your local layout configuration maps straight to the active Docker Postgres engine instance:

bash

bun x turbo run db:push \--filter=@repo/database

Use code with caution.

3\. Start Frontend UI Sandboxes Simultaneously

With your core data pipelines and storage endpoints now live in the background, start the frontend developer preview servers for your web and mobile applications: \[[1](https://neon.com/guides/react-fastapi-rag-portfolio)\]

bash

bun run dev \--filter=web \--filter=mobile

Use code with caution.

🎉 Congratulations, Your Startup Blueprint is Complete\!

You have successfully designed a complete Domain-Driven Architecture Monorepo Template. Your system is fully equipped with:

- Encapsulated Features: Headless UI hooks co-located with domain logic, completely avoiding global code dumpsters.
- RozeBud Reference Modules: \`@repo/projections\` (SaaS admin modeling), \`@repo/knowledge-base\` (RAG ingest), and \`@repo/document-extraction\` (local/docling converters) — see [template-extraction-plan.md](./template-extraction-plan.md).
- Dynamic Adapters: Toggles for your Database, AI Framework, Storage Provider, Vector Store, and Logs via environment variables.
- Consistent Styling: The Shadcn Lyra preset cross-compiled automatically for both Web CSS and React Native JSON style maps.
- Fast Pipelines: Run by Bun, optimized by Turborepo caches, and enforced by strict structural ESLint import constraints.
