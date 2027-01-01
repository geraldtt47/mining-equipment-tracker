# ConMon (Asset Conmon Tracker)

**Architecture:** [ARCHITECTURE.md](ARCHITECTURE.md) — monorepo tiers, domain inventory, dependency rules, and data flow.

[![codecov](https://codecov.io/gh/YOUR_GITHUB_ORG/YOUR_REPO/graph/badge.svg)](https://codecov.io/gh/YOUR_GITHUB_ORG/YOUR_REPO)

**ConMon** (Condition Monitoring) is an offline-first Progressive Web Application for mining flotation plant inspections. Field **Artisans** capture component condition scores (1–5/NA), damage photos, and breakdown reports on rugged tablets. **Managers** review heat maps, analytics, and exports. **Admins** configure sites, hierarchy, users, notifications, and AI features.

Each deployment is a **single-tenant** inspection company (Better Auth Organization). **Preset:** `default` · **Topology:** `split` · **Backend:** PostgreSQL 16 + pgvector, Express, PowerSync — no Convex. AI is schema-ready via Mastra and pgvector; `aiEnabled` defaults to `false` until an Admin or Manager activates it.

## Table of contents

- [At a glance](#at-a-glance)
- [Repository layout](#repository-layout)
- [Features](#features)
  - [All roles](#all-roles)
  - [Artisan](#artisan)
  - [Manager](#manager)
  - [Admin](#admin)
- [Screenshots](#screenshots)
  - [Artisan](#artisan-1)
  - [Manager](#manager-1)
  - [Admin](#admin-1)
  - [AI analysis](#ai-analysis)
  - [People and roles](#people-and-roles)
- [How it works](#how-it-works)
- [Live environments](#live-environments)
- [Roles](#roles)
- [Technology stack](#technology-stack)
- [Monorepo layout](#monorepo-layout)
  - [Domain packages](#domain-packages-packagesdomains)
- [Prerequisites](#prerequisites)
- [Quick start](#quick-start)
  - [Troubleshooting](#troubleshooting)
- [Seed users (local defaults)](#seed-users-local-defaults)
- [Common commands](#common-commands)
- [Testing](#testing)
- [Theme, mobile, and Storybook](#theme-mobile-and-storybook)
- [Adding web components](#adding-web-components)
- [Using components](#using-components)
- [Deployment](#deployment)
- [Documentation](#documentation)
  - [Product](#product)
  - [Local infra and agents](#local-infra-and-agents)

## At a glance

| Field                 | Value                                                                                 |
| --------------------- | ------------------------------------------------------------------------------------- |
| **Repo slug**         | `asset-conmon-tracker`                                                                |
| **Workspaces**        | `apps/*`, `packages/domains/*`, `packages/features/*/*`, platform `packages/*`, `e2e` |
| **Product logic**     | Five `@repo/domain-*` + `@repo/shared` (+ growing `@repo/feature-*`)                  |
| **Preset / topology** | `default` / `split`                                                                   |
| **Database**          | PostgreSQL 16 + pgvector                                                              |
| **Primary surface**   | Web PWA (`apps/web`)                                                                  |
| **API**               | Express (`apps/api`)                                                                  |

## Repository layout

| Location                                                                                                     | Purpose                                                                                                                     |
| ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| [AGENTS.md](AGENTS.md), [CONTEXT.md](CONTEXT.md), [ARCHITECTURE.md](ARCHITECTURE.md)                         | Agent and architecture entrypoints                                                                                          |
| `apps/`, `packages/domains/`, `packages/features/`, platform `packages/`                                     | Applications, domains, features, and shared platform packages                                                               |
| [docs/](docs/)                                                                                               | Product specs, manual, deployment, design hub ([DESIGN.md](docs/DESIGN.md))                                                 |
| [docs/domain-driven-architecture/](docs/domain-driven-architecture/README.md)                                | DDA curriculum (start at README; ConMon mirror: [module 20](docs/domain-driven-architecture/20-conmon-reference-layout.md)) |
| [docs/architecture/domain-driven-architecture-full.md](docs/architecture/domain-driven-architecture-full.md) | Long-form DDA archive                                                                                                       |
| [plans/](plans/)                                                                                             | Feature epic ADRs                                                                                                           |
| `stitch/`, `prototype/`                                                                                      | Stitch contracts and OpenDesign HTML handoff                                                                                |
| `compose/`, `docker/`, `scripts/`                                                                            | Local infra and tooling                                                                                                     |
| `graphify-out/`                                                                                              | Local knowledge graph (gitignored)                                                                                          |

## Features

Primary MVP is the **web PWA**; the API backs auth, REST, PowerSync uploads, and background jobs. **Mobile** (`apps/mobile`) is Phase 7+ scaffold only.

### All roles

- Email/password sign-in, password reset, and organization **invitations** (React Email)
- **Site switcher** (sidebar-07) and role-based navigation
- Offline sync status and PWA app shell (service worker)

### Artisan

- **Inspection capture** on assigned cells: full-width sheet, segmented score toggles (1–5/NA), legend colors
- **Auto-save** drafts to local PowerSync SQLite; submit validates and syncs to Postgres
- **Damage photos** when scores need evidence (stored via API → MinIO)
- **Breakdown / incident** reports (separate from routine inspections)

### Manager

- **Heat map** and analytics over latest inspections (section tabs, cell grid)
- **Inspections datatable** with component columns color-coded per legend
- **CSV and PDF export**
- Breakdown review and team oversight

### Admin

- **Site hierarchy** CRUD: sites, sections, flotation cells, components
- **Users and invitations**; artisan assignments (site / section / cell scope)
- Per-site **email notification** settings (pg-boss delivery)
- **AI activation** toggle and batch embedding backfill when enabled

Happy-path detail: [docs/product/project-user-flows.md](docs/product/project-user-flows.md).

## Screenshots

Offline-first web PWA for flotation plant inspections—field capture, manager review, and admin configuration. Assets live in [apps/marketing/public/landing/](apps/marketing/public/landing/) (same captures as the optional [marketing site](apps/marketing)).

### Artisan

| Shift assignments                                                                                                                                                                         | Inspection sheet                                                                                                                                                                |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ![ConMon artisan shift assignments listing flotation cells assigned this shift by section, with offline sync and inspection history](apps/marketing/public/landing/artisan-dashboard.png) | ![ConMon inspection sheet scoring a disperser, hood, and rotor from 1 to 5, with a before photo required for a score of 2](apps/marketing/public/landing/inspection-sheets.png) |

| Inspection scores                                                                                                                                                           |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ![ConMon inspection scores for flotation cell 438FT04 showing component scores and evidence, submitted by the artisan](apps/marketing/public/landing/inspection-scores.png) |

### Manager

| Manager dashboard                                                                                                                                                           | Site dashboard                                                                                                                                                                                        |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ![ConMon manager dashboard with full site navigation, plant health, critical alerts, and colour-coded flotation cells](apps/marketing/public/landing/manager-dashboard.png) | ![ConMon site dashboard for Valterra Platinum showing plant health, critical alerts, shift completion, and colour-coded flotation cells by section](apps/marketing/public/landing/site-dashboard.png) |

| Damage review                                                                                                                                      | Reports and exports                                                                                                                                                                     |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ![ConMon damage review showing before and after photos of a severely damaged draft tube scored 1](apps/marketing/public/landing/damage-review.png) | ![ConMon reports and exports screen with section condition counts, component wear chart, and CSV, Excel, and PDF export buttons](apps/marketing/public/landing/reports-and-exports.png) |

### Admin

| Admin dashboard                                                                                                                                                                                    | Users and permissions                                                                                                                                                                 |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ![ConMon admin site dashboard with platform administration navigation for mining sites setup, users and access, AI settings, and notifications](apps/marketing/public/landing/admin-dashboard.png) | ![ConMon users and access screen listing people with Artisan, Manager, and Admin roles, status, and site-create permissions](apps/marketing/public/landing/users-and-permissions.png) |

| AI activation settings                                                                                                                                                   | System settings                                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| ![ConMon AI activation settings with enable toggle, analysis model selection, and vectorize backfill controls](apps/marketing/public/landing/ai-activation-settings.png) | ![ConMon system settings showing organisation name, slug, and timezone configuration](apps/marketing/public/landing/system-settings.png) |

### AI analysis

In-app Manager AI for wear trends and damage patterns across submitted inspections (when enabled for the organisation).

![ConMon AI Analysis screen asking about component wear trends for flotation cells, with suggested questions for critical rotors and disperser damage](apps/marketing/public/landing/ai-analysis.png)

Offline retrieval quality for Manager AI: `bun run rag:eval` · `bun run rag:eval:mock` · [docs/testing/rag-evaluation.md](docs/testing/rag-evaluation.md)

### People and roles

| Manager profile                                                                                                                              | Artisan profile                                                                                                                                    |
| -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| ![ConMon manager user profile showing role, active status, reporting line, and work history](apps/marketing/public/landing/manager-role.png) | ![ConMon artisan user profile showing submitted inspections, sites inspected, and cells inspected](apps/marketing/public/landing/artisan-role.png) |

**Also in the product:** Next.js marketing ([apps/marketing](apps/marketing), `bun run marketing:dev`) and Phase 7+ mobile scaffold ([apps/mobile](apps/mobile)).

## How it works

**Hierarchy:** `Organization → Site → Section → Flotation Cell → Inspection` (plus components and breakdown records).

1. The PWA keeps an offline **PowerSync SQLite** database and caches the app shell via the service worker.
2. When online, PowerSync **syncs** replicated rows from Postgres; local **mutations upload** through the Express API (auth + validation + Prisma transactions).
3. **Photos** upload to **MinIO** (S3-compatible) via presigned URLs from the API.
4. **pg-boss** runs server jobs: manager alerts, image processing, embedding generation.
5. **pgvector** embeddings are **server-only** — excluded from PowerSync sync rules.

```mermaid
flowchart TB
  subgraph clients [Clients]
    Web["Web PWA / tablet"]
    Mob["Mobile Expo Phase 7+"]
  end

  subgraph backend [Backend]
    API["apps/api Express"]
    Worker["pg-boss + Mastra worker"]
  end

  subgraph sync [Sync layer]
    PS["PowerSync Service"]
  end

  subgraph data [Data and storage]
    PG["PostgreSQL + pgvector"]
    MinIO["MinIO"]
  end

  Web -->|REST + upload| API
  Web <-->|WebSocket sync| PS
  PS --> PG
  API --> PG
  Worker --> PG
  API --> MinIO
  Mob -.->|future| API
  Mob -.->|future| PS
```

## Example production hosts (replace before deploy)

| Surface   | Example URL                          |
| --------- | ------------------------------------ |
| Marketing | `https://mydomain.com`               |
| App (PWA) | `https://app.mydomain.com`           |
| PowerSync | `https://sync.mydomain.com`          |

Hosted development is **local only** by default (`bun dev` + `bun run docker:infra:up`). Optional self-hosted staging is described in [docs/product/deployment.md](docs/product/deployment.md).

Example email from: `ConMon <noreply@mydomain.com>`

## Forking this repo

After you create the public GitHub repository, search and replace placeholder tokens:

| Token | Use |
| ----- | --- |
| `YOUR_GITHUB_ORG/YOUR_REPO` | README codecov badge, clone URLs in docs |
| `mydomain.com` / `app.mydomain.com` / `sync.mydomain.com` | DNS, Traefik `Host()`, `.env`, Compose |
| `ghcr.io/YOUR_GITHUB_ORG/YOUR_REPO` | Production Compose image override ([compose/README.md](compose/README.md)) |

Deploy workflows (`.github/workflows/deploy-*.yml`) are optional for forks — omit GitHub Environment secrets if you do not use Dokploy.

## Roles

| Role        | Primary responsibilities                                          |
| ----------- | ----------------------------------------------------------------- |
| **Admin**   | Sites, hierarchy, users, invitations, AI activation, org settings |
| **Manager** | Heat maps, analytics, exports, breakdown review, team oversight   |
| **Artisan** | Routine inspections, breakdown reports, offline field capture     |

## Technology stack

Condensed from [docs/product/project-tech-stack.md](docs/product/project-tech-stack.md). Full blueprint: [docs/product/system-architecture.md](docs/product/system-architecture.md).

| Layer              | Technology                                        | Location                          |
| ------------------ | ------------------------------------------------- | --------------------------------- |
| Runtime / monorepo | Bun, Turborepo                                    | root                              |
| Web UI             | React 18 + Vite PWA                               | `apps/web`                        |
| UI kit             | Tailwind v4 + shadcn/ui (Radix)                   | `@repo/ui`                        |
| Offline client DB  | PowerSync Web SDK                                 | `apps/web`                        |
| API                | Express                                           | `apps/api`                        |
| ORM / DB           | Prisma, PostgreSQL 16 + pgvector                  | `@repo/database`                  |
| Sync               | PowerSync Service                                 | Docker `:8080`                    |
| Auth               | Better Auth (email/password, organization, admin) | `@repo/auth`                      |
| Email              | React Email + Nodemailer                          | `@repo/email`                     |
| Jobs / AI          | pg-boss, Mastra                                   | `apps/api`                        |
| Object storage     | MinIO (local Compose; S3-compatible)              | Docker `:9000`                    |
| Domain logic       | Zod + domain `./api` hooks (TanStack Query)       | `@repo/domain-*` + `@repo/shared` |

## Monorepo layout

Dependency flow: **apps** → **features** → **domains** → **platform** (`@repo/ui`, `@repo/database`, …). Rules and diagrams: [ARCHITECTURE.md](ARCHITECTURE.md) · [docs/domain-driven-architecture/20-conmon-reference-layout.md](docs/domain-driven-architecture/20-conmon-reference-layout.md).

| Path                                | Package                         | Role                                                    |
| ----------------------------------- | ------------------------------- | ------------------------------------------------------- |
| `apps/web`                          | `web`                           | Primary MVP PWA (offline-first tablet UI)               |
| `apps/api`                          | `api`                           | Express — auth, REST, PowerSync upload, pg-boss workers |
| `apps/marketing`                    | `@repo/marketing`               | Next.js marketing site (split deploy)                   |
| `apps/mobile`                       | `@repo/mobile`                  | Expo + Uniwind (Phase 7+)                               |
| `apps/storybook`                    | `@repo/storybook`               | Web/desktop component catalog                           |
| `apps/storybook-native`             | `@repo/storybook-native`        | Native component catalog                                |
| `packages/features/assignments/web` | `@repo/feature-web-assignments` | Assignment widgets (first feature-package extraction)   |
| `packages/shared`                   | `@repo/shared`                  | HTTP client, React Query provider, cross-cutting Zod    |
| `packages/auth`                     | `@repo/auth`                    | Better Auth plugins                                     |
| `packages/database`                 | `@repo/database`                | Prisma schema, migrations, seeds                        |
| `packages/email`                    | `@repo/email`                   | React Email templates                                   |
| `packages/ui`                       | `@repo/ui`                      | Web UI (Tailwind v4 + shadcn/ui)                        |
| `packages/ui-mobile`                | `@repo/ui-mobile`               | React Native UI primitives                              |
| `packages/theme`                    | `@repo/theme`                   | Design tokens                                           |
| `infra/aws-local`                   | (private)                       | Optional LocalStack CDK demo (SNS → SQS)                |
| `e2e`                               | —                               | Playwright E2E (isolated `conmon_test` database)        |

### Domain packages (`packages/domains/*`)

| Package                    | Domain focus                                     |
| -------------------------- | ------------------------------------------------ |
| `@repo/domain-hierarchy`   | Sites, sections, flotation cells, components     |
| `@repo/domain-users`       | Users, invitations, admin config, notifications  |
| `@repo/domain-assignments` | Artisan assignment scope                         |
| `@repo/domain-inspections` | Inspection capture, scores, evidence, breakdowns |
| `@repo/domain-ai-analysis` | Manager AI, embeddings, RAG (when `aiEnabled`)   |

Each domain exposes `./schemas`, `./services`, `./api` (TanStack Query hooks), and `./offline` where PowerSync applies.

Apps are **presentation-only** — no direct `@repo/prisma`, `convex/react`, or database access in `apps/*`. DDA curriculum: [docs/domain-driven-architecture/README.md](docs/domain-driven-architecture/README.md).

## Prerequisites

- **Bun** 1.3+ (see `packageManager` in [package.json](package.json))
- **Node** ≥ 20
- **Docker** — Postgres, PowerSync, Mailpit, MinIO via Compose
- Copy environment file: `cp .env.example .env` (see [.env.example](.env.example))

## Quick start

```bash
bun install
bun run docker:infra:up    # alias: bun run docker:infra
bun run db:migrate
bun run docker:infra:post-migrate   # recreate PowerSync after schema exists
bun run seed
bun dev
```

- **API:** `http://localhost:3000`
- **Web:** `http://localhost:5173`
- **Postgres:** `localhost:5434`
- **Mailpit UI:** `http://localhost:8025`
- **MinIO API / console:** `http://localhost:9000` / `http://localhost:9001`
- **PowerSync:** `http://localhost:8080`
- **LocalStack (optional):** `http://localhost:4566` when `LOCALSTACK_ENABLED=true` — [localstack-and-aws-local-cdk.md](docs/deployment/localstack-and-aws-local-cdk.md)

### Troubleshooting

- **Port conflicts** — increment host ports in [compose/README.md](compose/README.md) and match `.env`.
- **MinIO image pull denied** (`minio/minio`) — local Compose uses **pgsty/silo** and **pgsty/mc**; see [compose/README.md](compose/README.md) (MinIO images section).
- **Prisma migrate / `vector` / modified migration (P3006)** — on local dev only: `bun run db:reset` then `bun run db:migrate` (details in [compose/README.md](compose/README.md)).

PowerSync sync issues → [docs/deployment/powersync-troubleshooting.md](docs/deployment/powersync-troubleshooting.md).

### Physical device or tunnel (mobile + webhooks)

1. Start the API: `bun run api:dev` (default `http://localhost:3000`).
2. Expose it with a tunnel, e.g. `ngrok http 3000`, and copy the HTTPS URL.
3. **Mobile:** set `EXPO_PUBLIC_API_URL` to that URL in `apps/mobile/.env.local` and restart Expo (`bun run mobile:dev`). The client sends `ngrok-skip-browser-warning` when needed ([`apps/mobile/lib/api.ts`](apps/mobile/lib/api.ts)).
4. **Auth cookies:** if sign-in fails through the tunnel, align `BETTER_AUTH_URL` and `CLIENT_ORIGIN` in the API `.env` with the ngrok HTTPS origin while testing.
5. **Outbound email:** local dev uses Mailpit (`http://localhost:8025`); production SMTP is optional.
6. **Inbound webhooks (e.g. Postmark):** point `https://<tunnel-host>/api/webhooks/...` at the API and set provider env vars from [`.env.example`](.env.example).

Full walkthrough: [docs/deployment/mobile-native-builds.md](docs/deployment/mobile-native-builds.md).

- `bun run dev:all` — every workspace with a `dev` script (mobile, Storybook, email, …)
- `bun run repair:dev` — rebuild workspace `node_modules`, kill dev ports, restart `dev`

## Seed users (local defaults)

| Role    | Email               | Password    |
| ------- | ------------------- | ----------- |
| Admin   | admin@admin.com     | password123 |
| Manager | manager@manager.com | password123 |
| Artisan | artisan@artisan.com | password123 |

- `bun run seed:admin-only` — remove Manager + Artisan after demo (`seed:strip-demo` alias)
- `bun run seed:mining-demo` — full 4-site mining demo data
- `bun run seed:mining-demo:clean` — reset mining demo data

## Common commands

| Area               | Commands                                                                                                                                                                                                                              |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dev                | `bun dev`, `bun run web:dev`, `bun run api:dev`, `bun run marketing:dev`, `bun run email:dev`                                                                                                                                         |
| Quality            | `bun run lint:fast` (Oxlint), `bun run lint`, `bun run typecheck`, `bun run build`                                                                                                                                                    |
| Tests              | `bun run test`, `bun run test:unit`, `bun run test:coverage` — [docs/testing/codecov.md](docs/testing/codecov.md)                                                                                                                     |
| RAG evaluation     | `bun run rag:eval`, `bun run rag:eval:mock`, `bun run rag:eval:report` — golden-set quality for Manager AI (`eval/rag/`; live needs vectorized demo) — [docs/testing/rag-evaluation.md](docs/testing/rag-evaluation.md)               |
| E2E                | `bun run e2e:db:setup`, `bun run e2e:db:reset` — see [docs/testing/e2e-test-database.md](docs/testing/e2e-test-database.md)                                                                                                           |
| Database           | `bun run db:generate`, `bun run db:migrate`, `bun run db:reset`, `bun run db:studio`                                                                                                                                                  |
| Docker             | `bun run docker:infra:up` (`docker:infra` alias), `docker:infra:down`, `docker:infra:verify`, `docker:infra:post-migrate`; optional LocalStack + `aws:local:deploy` → [localstack-and-aws-local-cdk.md](docs/deployment/localstack-and-aws-local-cdk.md) |
| Theme              | `bun run theme:build`, `bun run theme:set -- vega`                                                                                                                                                                                    |
| Mobile / Storybook | `bun run mobile:dev`, `bun run storybook:dev`, `bun run storybook-native:dev`                                                                                                                                                         |

Full script reference: [docs/manual/13-package-json-scripts.md](docs/manual/13-package-json-scripts.md)

## Testing

- **Web:** Vitest + React Testing Library; Playwright E2E against isolated DB `conmon_test` (never `conmon_db`)
- **API / domains:** `bun:test`
- **Mobile:** Jest (`jest-expo`) in CI; Maestro flows via `bun run mobile:maestro` (not PR CI)
- **RAG evaluation:** Optional local harness (`bun run rag:eval`) scores retrieval + excerpt-based answers against `eval/rag/datasets/conmon-golden.json` using `@ikrigel/ragas-lib-typescript`; reports under `eval/rag/output/`. See [docs/testing/rag-evaluation.md](docs/testing/rag-evaluation.md).

Setup: [docs/testing/e2e-test-database.md](docs/testing/e2e-test-database.md) · Mobile: [docs/testing/mobile-unit-testing.md](docs/testing/mobile-unit-testing.md)

## Theme, mobile, and Storybook

```bash
bun run theme:build
bun run theme:set -- vega   # vega | lyra | nova | maia | mira | luma | sera | rhea
bun run mobile:dev
bun run storybook:dev
bun run storybook-native:dev
```

See [docs/manual/05-theme-and-brand.md](docs/manual/05-theme-and-brand.md), [docs/manual/09-mobile-app-scaffold.md](docs/manual/09-mobile-app-scaffold.md), [docs/manual/06-storybook-chromatic.md](docs/manual/06-storybook-chromatic.md).

## Adding web components

Add shadcn components to the shared UI package. This repo uses the **Radix UI** shadcn preset (`radix-vega` in `packages/ui/components.json`) — prefer Radix primitives from `@repo/ui`; use Base UI only when Radix cannot meet the requirement (document exceptions in PRs). See `.cursor/rules/shadcn-radix-ui.mdc`.

```bash
bunx shadcn@latest add button -c packages/ui
```

Components are placed in `packages/ui/src/components`.

## Using components

Import from the `ui` package in apps:

```tsx
import { Button } from "@repo/ui/components/button"
```

## Deployment

- **CI:** GitHub Actions on PR and push to `main`, `master`, or `development` — lint, typecheck, build, unit tests, Playwright E2E
- **Deploy:** Dokploy webhooks after CI success (`your-app-development` / `your-app-production`)
- **Single origin:** PWA and `/api/*` served from one Express container (port 3000); PowerSync on the sync subdomain

Full guide: [docs/product/deployment.md](docs/product/deployment.md)

## Documentation

### Product

- [Project summary](docs/product/project-summary.md) — one-page orientation
- [Technology stack](docs/product/project-tech-stack.md) — stack table and diagrams
- [System architecture](docs/product/system-architecture.md) — full blueprint
- [Project scope](docs/product/project-scope.md) — MVP boundaries and score scale
- [User flows](docs/product/project-user-flows.md) — role-based happy paths
- [Implementation plan](docs/product/project-implementation-plan.md) — phased delivery checklist (Phases 0–7)
- [Product docs index](docs/product/README.md)
- [Design hub](docs/DESIGN.md)
- [Feature epics (ADRs)](plans/README.md)

### Local infra and agents

- [compose/README.md](compose/README.md) — Docker Compose, ports, MinIO images, migrate troubleshooting
- [Deployment guides](docs/deployment/README.md) — PowerSync, CI/CD, Dokploy ops index
- [LocalStack + local CDK](docs/deployment/localstack-and-aws-local-cdk.md) — opt-in emulated AWS
- [AGENTS.md](AGENTS.md) — commands, workspaces, conventions
- [CONTEXT.md](CONTEXT.md) — short agent orientation
- [docs/agents-reference.md](docs/agents-reference.md) — extended monorepo map
- [Getting started (manual)](docs/manual/00-getting-started.md) — template and monorepo concepts
