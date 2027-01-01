# System Architecture

**ConMon** (Asset Conmon Tracker) · Bun `1.3.11` · Turborepo · PostgreSQL 16 + pgvector · Express API · Vite PWA · PowerSync offline sync

Related: [README.md](README.md) · [CONTEXT.md](CONTEXT.md) · [docs/product/system-architecture.md](docs/product/system-architecture.md) · [docs/codebase/README.md](docs/codebase/README.md) (where-to-edit inventory) · [domain-driven-architecture/README.md](docs/domain-driven-architecture/README.md) · ConMon hub mirror [20-conmon-reference-layout.md](docs/domain-driven-architecture/20-conmon-reference-layout.md)

---

## 1. Architectural Philosophy

This monorepo implements a **Modular Domain-Driven Design (DDD)** and **Clean Architecture** topology powered by **Bun** and **Turborepo**. It enforces a strict separation between **pure business logic (Domains)**, **platform-specific UI slices (Features)**, **infrastructure adapters**, and **thin application shells**.

### Core Principles

- **Apps Are Thin Skins:** Routing shells (`apps/*`) contain zero business logic, validation schemas, or direct database queries. They compose exported feature widgets and inject platform-specific adapters.
- **Platform-Agnostic Domains (`packages/domains/*`):** Core business rules, Zod validation schemas, TypeScript domain models, and TanStack Query hooks live in pure TypeScript packages with zero dependency on React DOM, React Native, or UI libraries.
- **Colocated Feature Widgets (`packages/features/*/*`):** Platform-specific UI components are grouped by domain and target platform (`web`, `mobile`). Internal components remain private; only composed **Widgets** are exported via the package entry point.
- **Dependency Inversion via Adapters:** Cross-platform differences (storage, navigation, file pickers, payment gateways) are abstracted behind TypeScript interfaces in the domain/shared layer and injected at the application boundary.

### ConMon-specific posture

| Concern               | Where it lives                                                                                                                         |
| :-------------------- | :------------------------------------------------------------------------------------------------------------------------------------- |
| **Offline sync**      | PowerSync Web SDK in `apps/web`; domain `./offline` modules + `@repo/shared/local-db` port                                             |
| **Auth**              | `@repo/auth` (Better Auth plugins); HTTP mount in `apps/api` only                                                                      |
| **Persistence**       | Prisma in `@repo/database`; **only** `apps/api` (and platform packages) touch the database                                             |
| **Product contracts** | Five `@repo/domain-*` packages + `@repo/shared` (HTTP, query provider, cross-cutting Zod)                                              |
| **MVP UI**            | Most web screens still live under `apps/web/src` while feature packages grow (`@repo/feature-web-assignments` is the first extraction) |

Domains use **React Query hooks** with a `react` peer dependency—they are “headless” (no `@repo/ui` / `@repo/ui-mobile`), not free of React entirely.

---

## 2. Monorepo Topology & Dependency Rules

Workspaces (root `package.json`): `apps/*`, `packages/*`, `packages/domains/*`, `packages/features/*/*`, `e2e`.

| Tier                       | Workspace Path                                             | Responsibility                                                                                             | Allowed Dependencies                                                                                                          |
| :------------------------- | :--------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------- |
| **1. Applications**        | `apps/*`                                                   | Entry points, routing, provider mounting, and platform adapter injection.                                  | `feature`, `domain`, `shared`, `platform` _(see ESLint `boundaries/element-types` in [eslint.config.mjs](eslint.config.mjs))_ |
| **2. Features (UI)**       | `packages/features/<domain>/{web,mobile}`                  | Smart UI widgets combining domain hooks with platform UI primitives.                                       | Matching `domain`, `shared`, platform `ui` / `ui-mobile` _(cross-feature imports forbidden)_                                  |
| **3. Domains (Core)**      | `packages/domains/<domain>`                                | Single source of truth: Zod schemas, domain models, business rules, API/query hooks, offline declarations. | `shared` and **other domains** only _(no UI packages; no `@repo/database`)_                                                   |
| **4. Infrastructure & UI** | `packages/{ui,ui-mobile,theme,auth,database,email,shared}` | Design-system primitives, tokens, auth server config, Prisma, email templates, HTTP/query factories.       | `platform` ↔ `platform`, `shared` _(domains must not import platform UI)_                                                     |

**ESLint boundary zones** (`eslint-plugin-boundaries`):

| From type  | May import types                                 |
| :--------- | :----------------------------------------------- |
| `app`      | `app`, `feature`, `domain`, `shared`, `platform` |
| `feature`  | `domain`, `shared`, `platform`                   |
| `domain`   | `shared`, `domain`                               |
| `platform` | `platform`, `shared`                             |
| `shared`   | `shared`                                         |

**Additional client-app rules** ([eslint.shared.mjs](eslint.shared.mjs), [`.oxlintrc.json`](.oxlintrc.json)): `apps/web`, `apps/mobile`, and `apps/marketing` must not import `@repo/database`, `@prisma/client`, or `convex/*`; mobile must not import `@repo/ui` (use `@repo/ui-mobile`).

### Deployable applications (`apps/*`)

| App                  | Package                  | Role                                                            | Typical workspace imports                                                                          |
| :------------------- | :----------------------- | :-------------------------------------------------------------- | :------------------------------------------------------------------------------------------------- |
| **Web PWA**          | `web`                    | Primary MVP — Vite, React Router, PowerSync, offline inspection | All five `@repo/domain-*`, `@repo/shared`, `@repo/ui`                                              |
| **API**              | `api`                    | Express — REST, Better Auth, uploads, pg-boss, Mastra RAG       | `@repo/domain-*` (schemas/services), `@repo/database`, `@repo/auth`, `@repo/email`, `@repo/shared` |
| **Mobile**           | `@repo/mobile`           | Expo / Expo Router (Phase 7+ scaffold)                          | `@repo/domain-hierarchy`, `@repo/domain-users`, `@repo/shared`, `@repo/ui-mobile`, `@repo/theme`   |
| **Marketing**        | `@repo/marketing`        | Next.js landing (split deploy)                                  | `@repo/ui`                                                                                         |
| **Storybook**        | `@repo/storybook`        | Web component catalog                                           | `@repo/ui`                                                                                         |
| **Storybook Native** | `@repo/storybook-native` | Native component catalog                                        | `@repo/ui-mobile`                                                                                  |

### Topology diagram

```mermaid
flowchart TD
  subgraph apps["Tier 1 — Applications"]
    WEB["apps/web<br/>Vite PWA"]
    API["apps/api<br/>Express"]
    MOB["apps/mobile<br/>Expo"]
    MKT["apps/marketing<br/>Next.js"]
  end

  subgraph features["Tier 2 — Features"]
    F_ASSIGN["@repo/feature-web-assignments<br/>packages/features/assignments/web"]
  end

  subgraph domains["Tier 3 — Domains"]
    D_H["@repo/domain-hierarchy"]
    D_U["@repo/domain-users"]
    D_A["@repo/domain-assignments"]
    D_I["@repo/domain-inspections"]
    D_AI["@repo/domain-ai-analysis"]
  end

  subgraph infra["Tier 4 — Infrastructure & UI"]
    SH["@repo/shared"]
    UI["@repo/ui"]
    UIM["@repo/ui-mobile"]
    TH["@repo/theme"]
    AU["@repo/auth"]
    DB["@repo/database"]
    EM["@repo/email"]
  end

  WEB --> D_H & D_U & D_A & D_I & D_AI
  WEB --> SH & UI
  WEB -.->|"target"| F_ASSIGN

  F_ASSIGN --> D_A & D_H & SH & UI

  API --> D_H & D_U & D_A & D_I & D_AI & SH
  API --> AU & DB & EM

  MOB --> D_H & D_U & SH & UIM & TH
  MKT --> UI & TH

  D_H --> D_I
  D_U --> D_H
  D_A --> D_H
  D_AI --> D_H & D_I
  D_H & D_U & D_A & D_I & D_AI --> SH

  AU --> DB & EM
  UI --> TH
  UIM --> TH
```

Dashed edge: feature package exists; web still composes most assignment UI in-app today.

---

## 3. Domain & Feature Inventory

### Domain packages (`packages/domains/*`)

| Domain            | NPM package                | Public exports (`package.json`)                          | Depends on (domains)       | Web feature                                   | Mobile feature |
| :---------------- | :------------------------- | :------------------------------------------------------- | :------------------------- | :-------------------------------------------- | :------------- |
| **Hierarchy**     | `@repo/domain-hierarchy`   | `.` · `./schemas` · `./services` · `./api` · `./offline` | `@repo/domain-inspections` | — _(UI in `apps/web`)_                        | —              |
| **Users & admin** | `@repo/domain-users`       | same subpaths                                            | `@repo/domain-hierarchy`   | —                                             | —              |
| **Assignments**   | `@repo/domain-assignments` | same subpaths                                            | `@repo/domain-hierarchy`   | `@repo/feature-web-assignments` (`./widgets`) | — _(planned)_  |
| **Inspections**   | `@repo/domain-inspections` | same subpaths                                            | —                          | —                                             | —              |
| **AI analysis**   | `@repo/domain-ai-analysis` | same subpaths                                            | hierarchy, inspections     | —                                             | —              |

**Export semantics**

| Subpath      | Contents                                                                        |
| :----------- | :------------------------------------------------------------------------------ |
| `./schemas`  | Zod DTOs and form values shared by API + clients                                |
| `./services` | Pure functions (RBAC helpers, analytics, validation, score legend)              |
| `./api`      | TanStack Query hooks (`useXxxQuery`, mutations) over `@repo/shared/http`        |
| `./offline`  | PowerSync-oriented types / declarative table wiring (web adapter in `apps/web`) |

### Cross-cutting shared (`packages/shared`)

| Export                                                                   | Purpose                                      |
| :----------------------------------------------------------------------- | :------------------------------------------- |
| `.`                                                                      | Barrel                                       |
| `./http`                                                                 | Cookie-aware `fetch`, API error parsing      |
| `./config`                                                               | `setHeadlessConfig({ baseUrl })` for clients |
| `./query`                                                                | Shared `QueryClientProvider` wrapper         |
| `./local-db`                                                             | `LocalDbPort` for offline adapters           |
| `./schemas/common` · `./schemas/roles` · `./schemas/inspection-evidence` | Shared Zod not owned by a single domain      |

### Platform packages (`packages/*`)

| Package           | Role                                        |
| :---------------- | :------------------------------------------ |
| `@repo/ui`        | Web / desktop shadcn + Radix primitives     |
| `@repo/ui-mobile` | React Native (Uniwind) primitives           |
| `@repo/theme`     | Design tokens (Turbo `theme:build` gate)    |
| `@repo/auth`      | Better Auth configuration + server export   |
| `@repo/database`  | Prisma schema, migrations, generated client |
| `@repo/email`     | React Email templates                       |

### Feature packages (`packages/features/*/*`)

| Path                                | Package                         | Exported entry | Status                                             |
| :---------------------------------- | :------------------------------ | :------------- | :------------------------------------------------- |
| `packages/features/assignments/web` | `@repo/feature-web-assignments` | `./widgets`    | Shipped; reference pattern for further extractions |

---

## 4. Data Flow & End-to-End Type Safety

1. **Single Schema Source:** Request/response contracts are defined once using Zod inside `packages/domains/<domain>/src/schemas/`.
2. **Backend Validation:** API routes (`apps/api`) import `@repo/domain-<name>/schemas` and `@repo/domain-<name>/services` to validate and execute without pulling UI.
3. **Frontend Consumption:** Web (and future mobile/desktop) surfaces import `@repo/domain-<name>/api` TanStack Query hooks, guaranteeing shared types from Zod inference through to UI.
4. **HTTP boundary:** Clients call Express REST with session cookies via `@repo/shared/http`; hooks invalidate queries on mutation success.
5. **Offline path (web):** PowerSync replicates allowed Postgres rows into SQLite; domain `./offline` modules and `apps/web` repositories implement upload/sync against `apps/api` (photos via presigned MinIO URLs).

```mermaid
sequenceDiagram
  participant UI as apps/web or feature widget
  participant Hook as @repo/domain-*/api
  participant HTTP as @repo/shared/http
  participant API as apps/api Express
  participant Dom as @repo/domain-*/services
  participant DB as @repo/database Prisma

  UI->>Hook: useQuery / useMutation
  Hook->>HTTP: fetch /api/...
  HTTP->>API: REST + cookies
  API->>Dom: parse + business rules (Zod from ./schemas)
  Dom->>DB: Prisma (server only)
  DB-->>API: rows
  API-->>HTTP: JSON DTOs
  HTTP-->>Hook: typed data
  Hook-->>UI: render via @repo/ui
```

---

## 5. Automated Governance & Quality Gates

- **Boundary Enforcement:** `eslint-plugin-boundaries` in [eslint.config.mjs](eslint.config.mjs) fails CI when tier rules are violated (e.g. domain → UI, feature → feature). [eslint.shared.mjs](eslint.shared.mjs) and Oxlint mirror **no direct Prisma/database in client apps**. Run `bun run fallow:architecture` locally for an additional graph check ([AGENTS.md](AGENTS.md) Fallow task map).
- **Incremental Builds:** Turborepo caches `build`, `typecheck`, `lint:eslint`, `format:check`, `test`, and `test:coverage` with `^build`, `@repo/theme#build`, and `@repo/database#db:generate` where configured ([turbo.json](turbo.json)).
- **Fast Local Feedback:** Husky → lint-staged → `bun oxlint --deny-warnings` + `bun oxfmt` on staged sources ([lint-staged.config.js](lint-staged.config.js)); full CI runs `bun run lint:fast`, then Turbo `lint:eslint` + `format:check` + `typecheck` + `build` across web, api, marketing, platform, shared, and all domain packages ([.github/workflows/ci.yml](.github/workflows/ci.yml)).
- **Testing:** Vitest (`apps/web`), `bun:test` (`apps/api`, `packages/domains/*`), Jest (`apps/mobile`); coverage uploaded to Codecov for `web`, `api`, and domain paths ([codecov.yml](codecov.yml)).
- **AI doc parity:** `bun run sync:ai-docs` keeps [AGENTS.md](AGENTS.md) and [.github/copilot-instructions.md](.github/copilot-instructions.md) aligned.

---

_Last updated to reflect the removal of `@assetconmontracker/core` and the five-package domain split (2026-11)._
