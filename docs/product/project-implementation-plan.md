# ConMon Implementation Plan (MVP)

## Overview

This document is the **master executable roadmap** for ConMon — offline-first flotation plant condition monitoring. It is the primary checklist for human developers and Cursor agents: numbered tasks, status icons, API contracts, web routes, role visibility, and phase exit criteria.

**Deep dives and locked decisions** live in [plans/](../../plans/) per feature epic. When a decision is made after MVP planning, create `plans/<feature-slug>/` (copy [\_feature-template](../../plans/_feature-template/README.md)) and link it from the relevant phase below.

| Document                                           | Role                                                     |
| -------------------------------------------------- | -------------------------------------------------------- |
| [system-architecture.md](./system-architecture.md) | Stable blueprint: stack, domain model, sync rules, UI IA |
| [project-user-flows.md](./project-user-flows.md)   | Role-based happy paths and sequence diagrams             |
| [project-scope.md](./project-scope.md)             | MVP in/out of scope, score scale, reference CSV mapping  |
| [project-tech-stack.md](./project-tech-stack.md)   | Stack table and context diagram                          |
| [deployment.md](./deployment.md)                   | Dokploy, DNS, CI/CD, production env                      |
| [plans/README.md](../../plans/README.md)           | Feature epic index and ADR workflow                      |

**Database:** `postgres` · **Topology:** `split` · **API:** Express in `apps/api` · **Product package:** `@repo/domain-*` + `@repo/shared`

**Key constraint:** AI (Phase 5) is **required for MVP launch** but **`aiEnabled` defaults to `false`** until Admin/Manager activates it.

**Last verified against codebase:** 2026-08-20

---

## Implementation progress (summary)

| Phase | Focus                                        | Status                                       | Approx. complete |
| ----- | -------------------------------------------- | -------------------------------------------- | ---------------- |
| **0** | Foundation, Docker, CI/CD, auth, seed, email | **Complete** (code) · Dokploy deploy pending | ~95%             |
| **1** | Auth + sidebar shell + site switcher         | **Complete** (code)                          | ~100%            |
| **2** | Site hierarchy CRUD + assignments            | **Complete** (code)                          | ~100%            |
| **3** | PowerSync PWA + inspection capture           | **Complete** (code)                          | ~95%             |
| **4** | Analytics, heat map, exports, email          | **Complete** (code)                          | ~100%            |
| **5** | pg-boss, AI activation, Mastra               | **Complete** (code)                          | ~100%            |
| **6** | Hardening, E2E, staging deploy               | **Not started**                              | 0%               |
| **7** | Mobile Expo                                  | **Not started**                              | 0%               |

### What is working today

- **Monorepo scaffold:** Bun + Turborepo; `apps/web`, `apps/api`, `packages/auth`, `packages/database`, `packages/email`, `packages/ui`, `packages/theme`.
- **Auth:** Better Auth with `emailAndPassword` + `organization` + `admin` plugins in [`packages/auth/src/create-auth.ts`](../../packages/auth/src/create-auth.ts); mounted at `/api/auth/*` in [`apps/api/src/app.ts`](../../apps/api/src/app.ts).
- **Prisma (auth layer):** `User` (with `appRole`), `Session`, `Account`, `Organization`, `Member`, `Invitation` — see [`packages/database/prisma/schema.prisma`](../../packages/database/prisma/schema.prisma).
- **Seed:** Idempotent org + admin bootstrap — `bun run seed`; full 4-site mining demo — `bun run seed:mining-demo`, `bun run seed:mining-demo:clean` ([`apps/api/scripts/`](../../apps/api/scripts/)).
- **Email:** React Email templates (`invitation`, `password-reset`, `inspection-alert`, `breakdown-alert`); Nodemailer → Mailpit in dev; `bun run email:dev`.
- **Web auth UI:** Login, forgot-password, reset-password, accept-invitation, `ProtectedRoute`, role guards ([`apps/web/src/App.tsx`](../../apps/web/src/App.tsx)).
- **App shell:** sidebar-07 `AppShell` with role-based nav, site switcher, user menu, live PowerSync sync badge ([`apps/web/src/layouts/app-shell.tsx`](../../apps/web/src/layouts/app-shell.tsx)).
- **API RBAC:** `requireSession` / `requireAppRole` plus `/api/me` and `/api/rbac/*` stubs ([`apps/api/src/lib/auth-middleware.ts`](../../apps/api/src/lib/auth-middleware.ts)).
- **API health:** `GET /api/health` returns `{ status: "ok", service: "conmon-api" }`.
- **Docker Compose:** Postgres (pgvector), PowerSync, MinIO, Mailpit — [`compose/`](../../compose/).
- **CI/CD:** `ci.yml`, `deploy-production.yml`, `deploy-development.yml` in [`.github/workflows/`](../../.github/workflows/).
- **Env template:** [`.env.example`](../../.env.example) with `SEED_*`, `SMTP_*`, `MINIO_*`, auth vars.

### Remaining gaps (MVP)

- **`@repo/domain-*` + `@repo/shared`:** Auth, hierarchy, inspection, and breakdown Zod schemas plus HTTP hooks.
- **Product Prisma models:** Hierarchy + `Inspection`, `InspectionItem`, `InspectionPhoto`, `BreakdownReport` shipped.
- **Web shell:** Sidebar-07 + live site switcher and hierarchy screens.
- **REST product APIs:** Hierarchy, users, assignments, media presign, PowerSync upload, breakdown reports, AI settings/query shipped.
- **PowerSync + PWA:** Wired in `apps/web` + local compose `:8080`.
- **pg-boss workers:** `send-manager-alert`, `process-inspection-image`, `generate-embedding`, `batch-vectorize-org` in `apps/api`.
- **Mastra / AI:** Analysis agent + `/api/ai/*` in `apps/api`; default `aiEnabled=false`.
- **Playwright E2E:** Journeys 1–4 in `e2e/tests/`; CI gate on every PR.
- **Unit / component tests:** Scaffolded — `bun:test` + Vitest; default-on per phase.
- **Dokploy / DNS:** Operational setup — verify on first deploy ([deployment.md](./deployment.md)).

### Cross-cutting (outside phase checklist)

| Item                                | Status                                                                 |
| ----------------------------------- | ---------------------------------------------------------------------- |
| Prisma models (product)             | **Shipped** — hierarchy + inspections/breakdown                        |
| `@repo/domain-*` + `@repo/shared`   | **Shipped** (Phase 0 scaffold)                                         |
| Unit/API tests (`bun:test`)         | **Shipped** — Phase 0 scaffold                                         |
| Component tests (Vitest + RTL)      | **Shipped** — Phase 0 scaffold                                         |
| Mobile component tests (Jest + RTL) | **Shipped** — `apps/mobile` scaffold; CI `unit-tests`                  |
| Playwright E2E                      | ✅ Journeys 1–4 + CI                                                   |
| CI tests job                        | ✅ `unit-tests` + `e2e` jobs in `ci.yml`                               |
| CI (`.github/workflows/ci.yml`)     | **Shipped** — lint, typecheck, build, `sync:ai-docs` (no test job yet) |
| Seed scripts                        | **Shipped** — auth users + org + hierarchy CSV seed                    |
| Route protection (web)              | **Shipped** — `ProtectedRoute` + `RoleGuard` `allowedRoles`            |
| API RBAC middleware                 | **Shipped** — `requireSession` / `requireAppRole`                      |
| AI agent docs sync                  | `bun run sync:ai-docs` — keep `.cursor/` ↔ `.github/` in parity        |

---

## Automated testing strategy

Full pyramid spec: [domain-driven-architecture/11-testing-pyramid.md](../domain-driven-architecture/11-testing-pyramid.md) · E2E DB isolation: [docs/testing/e2e-test-database.md](../testing/e2e-test-database.md) · Mobile Jest: [docs/testing/mobile-unit-testing.md](../testing/mobile-unit-testing.md) · Rules: `.cursor/rules/testing-unit.mdc`, `testing-component.mdc`, `testing-e2e.mdc`, `testing-mobile.mdc`

### Pyramid (default-on per layer)

| Layer              | Target          | Tool                     | When to write                                                      | ConMon location                                       |
| ------------------ | --------------- | ------------------------ | ------------------------------------------------------------------ | ----------------------------------------------------- |
| Unit / integration | ~70%            | `bun:test`               | **Same task** as new Zod schema, Express route, or core pure logic | `packages/domains/*/src/__tests__/`, `apps/api/test/` |
| Component (web)    | ~20%            | Vitest + RTL + MSW       | **Same task** as new page/component with non-trivial logic         | `apps/web/src/**/*.test.tsx`, `apps/web/test/`        |
| Component (mobile) | With Phase 7 UI | Jest + `jest-expo` + RTL | **Same task** as new mobile screen / `@repo/ui-mobile` logic       | `apps/mobile/**/*.test.tsx`                           |
| Web E2E            | ~10%            | Playwright               | **Explicit** critical journeys; Phase 6 CI gate                    | `e2e/tests/`                                          |
| Mobile E2E         | Post-MVP        | Maestro                  | Local / pre-release smoke (not default PR CI)                      | `apps/mobile/maestro/flows/`                          |

### Target test layout

```
packages/domains/*/src/__tests__/   # Zod + pure helpers
apps/api/test/                                    # route handlers (mock Prisma/auth)
apps/web/src/**/*.test.tsx                        # Vitest component tests
apps/web/test/setup.ts                            # RTL, MSW, renderWithProviders
e2e/tests/                                        # Playwright
e2e/lib/                                          # global-setup, loadTestEnv
apps/mobile/**/*.test.tsx                         # Jest + RTL (jest-expo)
apps/mobile/maestro/flows/                        # Maestro
```

### Deployable `apps/*` coverage

| App                                       | Tests                        | CI (PR)                                                                             |
| ----------------------------------------- | ---------------------------- | ----------------------------------------------------------------------------------- |
| `apps/web`                                | Vitest + Playwright journeys | `unit-tests` + `e2e`                                                                |
| `apps/api`                                | `bun:test`                   | `unit-tests`                                                                        |
| `apps/mobile`                             | Jest + Maestro smoke         | `unit-tests` (Jest only)                                                            |
| `apps/storybook`, `apps/storybook-native` | Optional Storybook only      | —                                                                                   |
| `marketing` (landing)                     | Vitest when added            | ✅ `apps/marketing` Next.js landing from OpenDesign (`bun run marketing:dev` :3002) |
| Future `dashboard`, `desktop`             | Vitest or Jest when added    | Same pattern as sibling                                                             |

### E2E database policy

| Database      | Purpose                      | Connection                                  |
| ------------- | ---------------------------- | ------------------------------------------- |
| `conmon_db`   | Local dev (`bun dev`, seeds) | `localhost:5434` (host) → container `5432`  |
| `conmon_test` | Playwright only              | Same pgvector instance; separate logical DB |

Never run E2E against `conmon_db`. See [compose/README.md](../../compose/README.md) for host port conflicts.

### Critical E2E journeys (MVP)

| #   | Journey                                           | Build in    | CI gate                                                          |
| --- | ------------------------------------------------- | ----------- | ---------------------------------------------------------------- |
| 1   | Login → role home redirect                        | Phase 1 / 6 | ✅ Phase 6                                                       |
| 2   | Admin creates site + section + cell               | Phase 2 / 6 | ✅ Phase 6                                                       |
| 3   | Artisan submits inspection (photo when score ≤ 2) | Phase 3 / 6 | ✅ Phase 6                                                       |
| 4   | Manager heat map + CSV export                     | Phase 4 / 6 | ✅ Phase 6                                                       |
| 5   | AI query when `aiEnabled` (optional smoke)        | Phase 5 / 6 | Optional — page load in CI; full query when `OPENAI_API_KEY` set |

**Not E2E** (use component tests): form validation, loading/error UI, toggle-group behavior, modal open/close.

**PowerSync offline:** mock PowerSync client in component tests; hierarchy + photo flush replicated via PowerSync sync rules; optional offline browser E2E in Phase 6+.

### When tests run

```mermaid
flowchart LR
  subgraph perPhase [Per phase default-on]
    Unit[bun:test]
    Comp[Vitest component]
  end
  subgraph phase6 [Phase 6 CI]
    E2E[Playwright vs conmon_test]
  end
  Unit --> Comp
  Comp --> E2E
```

---

## Database schema diagram (Prisma)

```mermaid
erDiagram
    Organization ||--o{ Member : has
    Organization ||--o{ Site : owns
    Organization ||--o| OrganizationAiSetting : configures
    User ||--o{ Member : joins
    User ||--o{ UserSiteAssignment : assigned
    User ||--o{ Inspection : captures
    Site ||--o{ Section : contains
    Site ||--o{ ComponentTemplate : defines
    Site ||--o| SiteNotificationSetting : notifies
    Section ||--o{ FlotationCell : contains
    FlotationCell ||--o{ Inspection : inspected
    FlotationCell ||--o{ BreakdownReport : incidents
    Inspection ||--o{ InspectionItem : scores
    Inspection ||--o{ InspectionPhoto : photos
    ComponentTemplate ||--o{ InspectionItem : scored_on
```

### Prisma schema tables breakdown

#### Phase 0 — Implemented (auth & org)

- **User**, **Session**, **Account**, **Verification** — Better Auth identity
- **Organization**, **Member**, **Invitation** — single-tenant org plugin

#### Phase 2 — Site hierarchy (shipped)

- **Site** — mining plant under organization (`name`, `slug`, `organizationId`)
- **Section** — plant section (`name`, `description`, `siteId`, `sortOrder`)
- **FlotationCell** — cell (`cellNumber`, `cellType`, `description`, `imageUrl`, `sectionId`)
- **ComponentTemplate** — site-level inspectable list (`name`, `sortOrder`, `siteId`)
- **UserSiteAssignment** — artisan scope (`userId`, `siteId`, `sectionId?`, `cellId?`, unique `scopeKey`)
- **`User.canCreateSites`** — Manager flag for site creation

#### Phase 3 — Inspections (shipped)

- **Inspection** — session (`cellId`, `artisanId`, `inspectionDate`, `status` DRAFT|SUBMITTED, optional `embedding` pgvector server-only)
- **InspectionItem** — per-component (`inspectionId`, `componentId`, `score`, `damageNotes`)
- **InspectionPhoto** — MinIO key (`inspectionId`, `componentId`, `storageKey`, `thumbnailKey`)
- **BreakdownReport** — incident record (fields from [Email.csv](./reference-files/Email.csv))

#### Phase 4 — Notifications (shipped)

- **SiteNotificationSetting** — per-site email rules (`criticalInspection`, `breakdownSubmitted`, `everyInspection`)

#### Phase 5 — AI (shipped)

- **OrganizationAiSetting** — `aiEnabled` (default `false`), `vectorizationStatus`, `lastVectorizedAt`, `scheduledAt`

**pgvector:** `Inspection.embedding` as `Unsupported("vector(1536)")?` — written via `$executeRaw` in pg-boss worker; **excluded from PowerSync sync rules**.

---

## Full application flow

```mermaid
flowchart TD
    subgraph Auth["Phase 0–1 — Auth"]
        Login[Login Better Auth]
        Session[Session cookie]
    end

    subgraph Admin["Phase 2 — Hierarchy REST"]
        SiteCRUD[Sites Sections Cells Components]
        Assign[Artisan assignments]
        SiteCRUD --> PG[(PostgreSQL)]
        Assign --> PG
    end

    subgraph Sync["Phase 3 — PowerSync"]
        PSClient[PowerSync Web SQLite]
        PSvc[PowerSync Service]
        Upload[POST /api/powersync/upload]
        PSClient <-->|sync| PSvc
        PSvc --> PG
        PSClient -->|mutations| Upload
        Upload --> PG
    end

    subgraph Field["Phase 3 — Artisan capture"]
        Sheet[Inspection Sheet offline]
        Photos[WebP photos presign MinIO]
        Sheet --> PSClient
        Photos --> MinIO[MinIO]
    end

    subgraph Manager["Phase 4 — Analytics"]
        HeatMap[Section heat map]
        Export[CSV PDF client-side]
        EmailJob[pg-boss send-manager-alert]
        HeatMap --> PSClient
        Export --> PSClient
        EmailJob --> Mail[Nodemailer]
    end

    subgraph AI["Phase 5 — AI default off"]
        Activate[Admin activates aiEnabled]
        EmbedJob[generate-embedding pg-boss]
        Query[POST /api/ai/query Mastra]
        Activate --> EmbedJob
        EmbedJob --> PG
        Query --> PG
    end

    Login --> Session
    Session --> SiteCRUD
    Session --> PSClient
    Session --> HeatMap
    Session --> Query
```

### Data path decisions (locked)

1. **Hierarchy admin writes:** REST → Postgres → PowerSync replicates to clients for offline reads.
2. **Inspections:** PowerSync offline-first; `POST /api/powersync/upload` applies mutation batches via Prisma transactions.
3. **Photos:** Presigned MinIO upload when online; local blob until confirmed, then purge.
4. **Exports:** **Client-side** CSV/PDF from PowerSync-fed TanStack Table (offline-capable for managers).
5. **AI at launch:** Fully implemented; `OrganizationAiSetting.aiEnabled = false` by default; nav hidden until activation.

---

## Web application map

### Route table

| Route                          | Page                        | Roles                            | shadcn / UI components                                                                                              |
| ------------------------------ | --------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `/login`                       | Sign in                     | Public                           | `Card`, `Field`, `Input`, `Button`, `Spinner`                                                                       |
| `/forgot-password`             | Password reset request      | Public                           | `Card`, `Input`, `Button`                                                                                           |
| `/reset-password`              | Set new password            | Public (token)                   | `Card`, `Input`, `Button`                                                                                           |
| `/accept-invitation/:id`       | Accept org invite           | Public (invite)                  | `Card`, `Input`, `Button`                                                                                           |
| `/`                            | Redirect to role home       | Authenticated                    | —                                                                                                                   |
| `/*` (app shell)               | **sidebar-07** layout       | Authenticated                    | `SidebarProvider`, `Sidebar`, `SidebarInset`                                                                        |
| `/sites/:siteId`               | Section tabs + cell grid    | Admin, Manager (scoped)          | `Tabs`, `Dialog`, `Card`, `Input`, `Select`, `Button`, `Tooltip`                                                    |
| `/sites/:siteId/cells/:cellId` | Inspections datatable       | Admin, Manager, Artisan (scoped) | TanStack Table, `Button`, `Breadcrumb`, back nav                                                                    |
| _(sheet)_                      | New / edit inspection       | Artisan (assigned)               | full-width `Sheet`, `ToggleGroup`, `Textarea`, photo `Input`                                                        |
| `/admin/overview`              | Platform overview           | Admin                            | ✅ `Card` stat cards, sites table, quick links (`usePlatformOverviewQuery`)                                         |
| `/admin/users`                 | Users & access              | Admin, Manager                   | `Table`, `Dialog`, invite form, action column, status filter                                                        |
| `/admin/users/:userId`         | User profile + work history | Admin, Manager                   | `Card`, breadcrumbs, recent work table, archive/revoke actions                                                      |
| `/admin/notifications`         | Site notification rules     | Admin, Manager                   | `Switch`, `Form`, per-site tabs                                                                                     |
| `/admin/ai`                    | AI activation & schedule    | Admin, Manager                   | `Card`, `Button`, status badges                                                                                     |
| `/admin/settings`              | System settings             | Admin                            | `Card`, form fields                                                                                                 |
| `/admin/audit`                 | Audit logs                  | Admin                            | `Table`, filters                                                                                                    |
| `/manager/dashboard`           | Site dashboard + heat map   | Admin, Manager                   | `Card`, section grid, color legend                                                                                  |
| `/manager/damage-review`       | Critical photo queue        | Admin, Manager                   | `Sheet`, image viewer, `Badge`                                                                                      |
| `/manager/reports`             | Reports & exports           | Admin, Manager                   | `Button`, export actions                                                                                            |
| `/manager/assignments`         | Shift assignments           | Admin, Manager                   | priority queue, filters, assign/reassign                                                                            |
| `/manager/ai`                  | AI Analysis chat            | Admin, Manager if `aiEnabled`    | chat UI, date `Select`, section filter                                                                              |
| `/artisan/assignments`         | Shift assignments           | Artisan                          | priority queue, resolved cells, cell links                                                                          |
| `/artisan/sync`                | Offline sync queue          | Artisan, Admin                   | signal lamp, KPI cards, searchable upload queue table (operation, cell no., summary, time), Admin diagnostics strip |
| `/artisan/history`             | Inspection history          | Admin, Manager, Artisan          | Ledger table: Date → Cell No. → Status, filters, status badges, worst-score chip, row actions                       |
| _(modal/sheet)_                | Breakdown / incident form   | Artisan, Manager                 | `Dialog` or `Sheet`, photo capture, fields from Email.csv                                                           |
| _(modal)_                      | Add Section                 | Admin, Manager*                  | `Dialog`, `Input`, `Textarea`                                                                                       |
| _(modal)_                      | Add / Edit Flotation Cell   | Admin, Manager*                  | `Dialog`, `Select`, multi-select artisans, image upload                                                             |

\*Manager when `canCreateSites` or general hierarchy permission per role table.

**File layout (target):**

```
apps/web/src/
  layouts/app-shell.tsx          # sidebar-07
  pages/
    login-page.tsx               # exists
    sites/site-page.tsx
    sites/cell-detail-page.tsx
    admin/users-page.tsx
    manager/dashboard-page.tsx
    artisan/assignments-page.tsx
  components/
    site-switcher.tsx            # TeamSwitcher pattern
    inspection/inspection-sheet.tsx
    cells/cell-card.tsx
    sync/sync-status-badge.tsx
    sync/sync-page-content.tsx
    sync/sync-signal-lamp.tsx
    sync/sync-queue-filters.tsx
    sync/sync-queue-table.tsx
    sync/layouts/sync-layout.tsx
```

### Role visibility matrix

| Nav item / action          | Admin | Manager | Artisan | Condition                                                      |
| -------------------------- | :---: | :-----: | :-----: | -------------------------------------------------------------- |
| Platform Overview          |  ✅   |   ❌    |   ❌    |                                                                |
| Site & Hierarchy Config    |  ✅   |   ✅    |   ❌    | Manager: if permitted                                          |
| Users & Access             |  ✅   |   ✅    |   ❌    | Manager: artisans only                                         |
| AI & Notification Settings |  ✅   |   ✅    |   ❌    |                                                                |
| Audit Logs                 |  ✅   |   ❌    |   ❌    | Admin only                                                     |
| System Settings            |  ✅   |   ❌    |   ❌    |                                                                |
| Site Dashboard (heat map)  |  ✅   |   ✅    |   ❌    |                                                                |
| Flotation Circuits         |  ✅   |   ✅    |   ❌    | Same as site cell grid                                         |
| Damage Review Queue        |  ✅   |   ✅    |   ❌    |                                                                |
| Reports & Exports          |  ✅   |   ✅    |   ❌    |                                                                |
| AI Analysis                |  ✅   |   ✅    |   ❌    | Only if `aiEnabled`                                            |
| Shift Assignments          |  ✅   |   ✅    |   ✅    | Artisan `/artisan/assignments`; Manager `/manager/assignments` |
| New Inspection             |  ✅   |  View   |   ✅    | Artisan on assigned cells                                      |
| Offline Sync Queue         |  ✅   |   ❌    |   ✅    |                                                                |
| Inspection History         |  ✅   |  View   |   ✅    | Artisan: own drafts + submitted                                |
| **+ Add Mining Site**      |  ✅   |   ⚠️    |   ❌    | Manager if `canCreateSites`                                    |
| **+ Add Section**          |  ✅   |   ✅    |   ❌    | Manager if permitted                                           |
| **+ Flotation Cell**       |  ✅   |   ✅    |   ❌    | Manager if permitted                                           |
| **+ New Inspection**       |  ✅   |   ❌    |   ✅    | Assigned cells only                                            |
| **Export CSV / PDF**       |  ✅   |   ✅    |   ❌    |                                                                |
| **Activate AI**            |  ✅   |   ✅    |   ❌    |                                                                |
| **Invite user**            |  ✅   |   ✅    |   ❌    | Manager: MANAGER/ARTISAN roles                                 |
| **Breakdown report**       |  ✅   |   ✅    |   ✅    |                                                                |

### Component score UI spec

From [Components Condition Legend.csv](./reference-files/Components%20Condition%20Legend.csv):

| Score | Label                                              | Toggle color | Photo required |
| ----- | -------------------------------------------------- | ------------ | -------------- |
| 1     | Severely damaged                                   | Red          | **Yes**        |
| 2     | Component defected: long term replacement required | Orange       | **Yes**        |
| 3     | Condition to be monitored                          | Yellow       | No             |
| 4     | Condition adequate                                 | Green        | No             |
| 5 / 6 | Not inspected / not applicable                     | Gray         | No             |

**UI:** 5-segment `ToggleGroup` — `[1] [2] [3] [4] [5/NA]`; button 5 maps to score 5 or 6 in storage. Legend text shown on select. Score ≤ 2 expands inline photo capture (`<input capture="environment">`) + `Textarea` notes. Touch targets ≥ 48×48 px.

**Heat map cell color:** latest **SUBMITTED** inspection per cell; color = **worst (minimum) component score**.

Default 12 components from [Floatation Cells Heat Map.csv](./reference-files/Floatation%20Cells%20Heat%20Map.csv): Disperser, Hood, Rotor, Draft tube, False bottom, Air pipe, Bearing, V-belts, Motor Pulley, Mechanism frame, Stand pipe, Stator.

---

## API contracts

Schemas live in `@repo/domain-*` + `@repo/shared` (Zod). Routes in `apps/api/src/routes/` are thin handlers; business logic in `@repo/domain-*/services`.

### Auth (Better Auth — Phase 0, shipped)

| Method | Path                                       | Auth             | Notes                                                       |
| ------ | ------------------------------------------ | ---------------- | ----------------------------------------------------------- |
| `*`    | `/api/auth/*`                              | Public / session | Better Auth handler — sign-in, sign-up, org invite, session |
| `POST` | `/api/auth/sign-in/email`                  | Public           | Email/password login                                        |
| `POST` | `/api/auth/sign-out`                       | Session          |                                                             |
| `POST` | `/api/auth/organization/invite-member`     | Admin/Manager    | Sends React Email invitation                                |
| `POST` | `/api/auth/organization/accept-invitation` | Invite token     |                                                             |

### Infrastructure (Phase 0, shipped)

| Method | Path          | Auth   | Response                                  |
| ------ | ------------- | ------ | ----------------------------------------- |
| `GET`  | `/api/health` | Public | `{ status: "ok", service: "conmon-api" }` |

### Sites & hierarchy (Phase 2)

| Method   | Path                                           | RBAC                               | Request body (summary)                                           | Response                                                     |
| -------- | ---------------------------------------------- | ---------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------ |
| `GET`    | `/api/sites`                                   | Authenticated                      | —                                                                | `{ sites: Site[] }`                                          |
| `POST`   | `/api/sites`                                   | Admin; Manager if `canCreateSites` | `{ name, slug? }`                                                | `{ site: Site }`                                             |
| `GET`    | `/api/sites/:siteId`                           | Authenticated (org member)         | —                                                                | `{ site: Site }`                                             |
| `PATCH`  | `/api/sites/:siteId`                           | Admin; Manager if permitted        | `{ name?, slug? }`                                               | `{ site: Site }`                                             |
| `DELETE` | `/api/sites/:siteId`                           | Admin                              | —                                                                | `204`                                                        |
| `GET`    | `/api/sites/:siteId/sections`                  | Authenticated                      | —                                                                | `{ sections: Section[] }`                                    |
| `POST`   | `/api/sites/:siteId/sections`                  | Admin; Manager if permitted        | `{ name, description?, sortOrder? }`                             | `{ section: Section }`                                       |
| `PATCH`  | `/api/sites/:siteId/sections/:sectionId`       | Admin; Manager if permitted        | `{ name?, description?, sortOrder? }`                            | `{ section: Section }`                                       |
| `DELETE` | `/api/sites/:siteId/sections/:sectionId`       | Admin; Manager if permitted        | —                                                                | `204`                                                        |
| `GET`    | `/api/sites/:siteId/sections/:sectionId/cells` | Authenticated                      | Query: `search`, `cellType`                                      | `{ cells: FlotationCell[] }`                                 |
| `POST`   | `/api/sites/:siteId/sections/:sectionId/cells` | Admin; Manager if permitted        | `{ cellNumber, cellType, description?, imageUrl?, artisanIds? }` | `{ cell: FlotationCell }`                                    |
| `GET`    | `/api/cells/:cellId`                           | Authenticated (scoped)             | —                                                                | `{ cell: FlotationCell }`                                    |
| `PATCH`  | `/api/cells/:cellId`                           | Admin; Manager if permitted        | Partial cell fields + `artisanIds?`                              | `{ cell: FlotationCell }`                                    |
| `DELETE` | `/api/cells/:cellId`                           | Admin; Manager if permitted        | —                                                                | `204`                                                        |
| `GET`    | `/api/sites/:siteId/components`                | Authenticated                      | —                                                                | `{ components: ComponentTemplate[] }`                        |
| `POST`   | `/api/sites/:siteId/components`                | Admin; Manager if permitted        | `{ name, sortOrder? }`                                           | `{ component: ComponentTemplate }`                           |
| `PATCH`  | `/api/sites/:siteId/components/:id`            | Admin; Manager if permitted        | `{ name?, sortOrder? }`                                          | `{ component: ComponentTemplate }`                           |
| `DELETE` | `/api/sites/:siteId/components/:id`            | Admin; Manager if permitted        | —                                                                | `204`                                                        |
| `PATCH`  | `/api/sites/:siteId/components/reorder`        | Admin; Manager if permitted        | `{ orderedIds: string[] }`                                       | `{ components: ComponentTemplate[] }`                        |
| `GET`    | `/api/assignments`                             | Admin; Manager                     | Query: `siteId`, `userId`                                        | `{ assignments: UserSiteAssignment[] }`                      |
| `POST`   | `/api/assignments`                             | Admin; Manager                     | `{ userId, siteId, sectionId?, cellId? }`                        | `{ assignment }`                                             |
| `DELETE` | `/api/assignments/:id`                         | Admin; Manager                     | —                                                                | `204`                                                        |
| `GET`    | `/api/users`                                   | Admin; Manager                     | Query: `status` (`active` \| `archived` \| `all`)                | `{ users: User[] }` (includes `archivedAt`, `accessRevoked`) |
| `GET`    | `/api/users/:userId`                           | Admin; Manager                     | —                                                                | `{ profile: UserProfile }`                                   |
| `GET`    | `/api/users/:userId/work`                      | Admin; Manager                     | Query: search, type, status, page                                | `{ items, pagination }`                                      |
| `PATCH`  | `/api/users/:userId`                           | Admin; Manager                     | `{ appRole?, canCreateSites? }`                                  | `{ user }`                                                   |
| `POST`   | `/api/users/:userId/archive`                   | Admin; Manager                     | —                                                                | `{ user }`                                                   |
| `POST`   | `/api/users/:userId/restore`                   | Admin; Manager                     | —                                                                | `{ user }`                                                   |
| `POST`   | `/api/users/:userId/revoke-access`             | Admin; Manager                     | —                                                                | `{ user }`                                                   |
| `POST`   | `/api/users/:userId/restore-access`            | Admin; Manager                     | —                                                                | `{ user }`                                                   |

### Media (Phase 3)

| Method | Path                 | RBAC                   | Request                                                                                        | Response                               |
| ------ | -------------------- | ---------------------- | ---------------------------------------------------------------------------------------------- | -------------------------------------- |
| `POST` | `/api/media/presign` | Authenticated          | `{ filename, contentType, purpose: "inspection" \| "breakdown", inspectionId?, componentId? }` | `{ uploadUrl, storageKey, expiresAt }` |
| `POST` | `/api/media/view`    | Authenticated (scoped) | `{ storageKey }`                                                                               | `{ viewUrl, storageKey, expiresAt }`   |

Client `PUT`s file to presigned URL; stores `storageKey` on `InspectionPhoto` or breakdown record.

### PowerSync (Phase 3)

| Method | Path                    | RBAC                            | Request                                    | Response                           |
| ------ | ----------------------- | ------------------------------- | ------------------------------------------ | ---------------------------------- |
| `POST` | `/api/powersync/upload` | Authenticated + PowerSync token | PowerSync mutation batch (CRUD operations) | `{ applied: number, errors?: [] }` |

Validates session, applies changes in Prisma transaction, enqueues pg-boss jobs on SUBMITTED inspections.

### Breakdown reports (Phase 3)

| Method | Path                         | RBAC                    | Request                                                                                                                                                                                 | Response                      |
| ------ | ---------------------------- | ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| `POST` | `/api/breakdown-reports`     | Artisan, Manager, Admin | Fields from [Email.csv](./reference-files/Email.csv): `cellId`, `componentId?`, `breakdownType`, `description`, `startedAt`, `endedAt`, `fitterName`, `spareAvailability`, `photoKeys?` | `{ report: BreakdownReport }` |
| `GET`  | `/api/breakdown-reports/:id` | Authenticated (scoped)  | —                                                                                                                                                                                       | `{ report }`                  |

### Notifications (Phase 4)

| Method | Path                                       | RBAC           | Request                                                          | Response                                |
| ------ | ------------------------------------------ | -------------- | ---------------------------------------------------------------- | --------------------------------------- |
| `GET`  | `/api/sites/:siteId/notification-settings` | Admin; Manager | —                                                                | `{ settings: SiteNotificationSetting }` |
| `PUT`  | `/api/sites/:siteId/notification-settings` | Admin; Manager | `{ criticalInspection?, breakdownSubmitted?, everyInspection? }` | `{ settings }`                          |

### AI (Phase 5 — ship disabled by default)

| Method | Path               | RBAC                          | Request                                       | Response                                                             |
| ------ | ------------------ | ----------------------------- | --------------------------------------------- | -------------------------------------------------------------------- |
| `GET`  | `/api/ai/settings` | Admin; Manager                | —                                             | `{ aiEnabled, vectorizationStatus, lastVectorizedAt, scheduledAt? }` |
| `PUT`  | `/api/ai/settings` | Admin; Manager                | `{ scheduledAt? }`                            | `{ settings }`                                                       |
| `POST` | `/api/ai/activate` | Admin; Manager                | `{ mode: "now" \| "schedule", scheduledAt? }` | `{ status: "QUEUED" }`                                               |
| `POST` | `/api/ai/query`    | Admin; Manager if `aiEnabled` | `{ query, dateFrom?, dateTo?, sectionId? }`   | `{ answer, charts?, sources? }`                                      |

---

## apps/api folder structure

**Current (minimal):**

```
apps/api/
  src/
    app.ts          # health, auth, prod SPA static
    index.ts
  scripts/
    seed.ts
    seed-admin-only.ts
```

**Target (by Phase 5):**

```
apps/api/src/
  index.ts                    # HTTP server entry (+ optional worker bootstrap)
  app.ts                      # createApp(), CORS, mount routers, SPA fallback
  lib/
    auth-middleware.ts        # getSession + requireAppRole(...)
    minio.ts                  # S3 client, presign helpers
    errors.ts                 # ApiError, consistent JSON errors
    pg-boss.ts                # Phase 4 — singleton + graceful shutdown
  routes/
    health.ts
    sites.ts
    sections.ts
    cells.ts
    components.ts
    assignments.ts
    users.ts
    media.ts
    powersync-upload.ts
    breakdown-reports.ts
    notification-settings.ts
    ai.ts
  workers/
    send-manager-alert.ts
    process-inspection-image.ts
    generate-embedding.ts
    batch-vectorize-org.ts
  mastra/
    index.ts
    agents/analysis-agent.ts
    tools/sql-aggregates.ts
    tools/vector-rag.ts
```

**DDA:** Apps are presentation-only at the HTTP boundary — validate with Zod from `@repo/domain-*` + `@repo/shared`, call core services, return JSON. No direct Prisma in `apps/web`.

---

## Phase 0: Foundation (Weeks 1–2)

> **Status (Aug 2026):** Code complete. Production Dokploy app + first deploy verification remain (see [dokploy-production-setup.md](../../deployment/dokploy-production-setup.md)).

### Goal

Establish monorepo infrastructure: Postgres + Docker, Better Auth, seed data, email templates, CI/CD scaffolding, and agent documentation — so Phase 1 can focus on the authenticated shell.

### Backend tasks

- ✅ **1.** Monorepo workspaces: `apps/web`, `apps/api`, `packages/auth`, `packages/database`, `packages/email`, `packages/ui`, `packages/theme`
- ✅ **2.** Prisma schema — auth & org models (`User.appRole`, `Organization`, `Member`, `Invitation`)
- ✅ **3.** Prisma migrations applied locally
- ✅ **4.** Better Auth: `emailAndPassword` + `organization` + `admin` plugins ([`packages/auth/src/create-auth.ts`](../../packages/auth/src/create-auth.ts))
- ✅ **5.** Express API: `GET /api/health`, `app.all("/api/auth/*", toNodeHandler(auth))` ([`apps/api/src/app.ts`](../../apps/api/src/app.ts))
- ✅ **6.** Seed scripts: `bun run seed` (org + 3 users), `bun run seed:admin-only` ([`apps/api/scripts/`](../../apps/api/scripts/))
- ✅ **7.** React Email templates: invitation, password-reset, inspection-alert, breakdown-alert
- ✅ **8.** Nodemailer transporter — `SMTP_*` env → Mailpit in dev ([`packages/auth/src/mailer.ts`](../../packages/auth/src/mailer.ts))
- ✅ **9.** `.env.example` with `SEED_*`, `SMTP_*`, `MINIO_*`, `DATABASE_URL`, auth vars
- ✅ **10.** Docker Compose: Postgres pgvector, PowerSync, MinIO, Mailpit ([`compose/docker-compose.yml`](../../compose/docker-compose.yml) + `docker-compose.local.yml`); local Postgres host port **5434** (container `5432`); port conflicts → [compose/README.md](../../compose/README.md)
- ✅ **11.** `docker/Dockerfile.app` multi-stage build for production single-origin
- ✅ **12.** GitHub Actions: `ci.yml`, `deploy-production.yml`, `deploy-development.yml`
- ✅ **13.** Scaffold `@repo/domain-*` + `@repo/shared` package (`zod` schemas, `./headless` export path)
- ⚠️ **14.** Dokploy `your-app-production` + `your-app-development` — [production setup](../deployment/dokploy-production-setup.md), [development setup](../deployment/dokploy-development-setup.md)
- ✅ **15.** DNS A record `app.mydomain.com` (dev subdomain deferred)

### Frontend / docs tasks

- ✅ **1.** Vite PWA shell in `apps/web` with React Router
- ✅ **2.** Theme: light default + `ThemeToggle` (System / Light / Dark)
- ✅ **3.** `docs/product/*` product docs (this plan, architecture, scope, flows)
- ✅ **4.** `bun run email:dev` — React Email preview on `:3001`
- ⚠️ **5.** `bun run sync:ai-docs` — run after AI doc edits

### Testing tasks

- ✅ **1.** Install `e2e/` workspace — `conmon_test`, Vite `:5173`, API proxy `:3000`
- ✅ **2.** Root scripts: `e2e:db:setup`, `e2e:db:reset`, `test`, `test:unit`
- ✅ **3.** `apps/web`: Vitest + RTL + MSW scaffold (`apps/web/test/setup.ts`, `renderWithProviders`)
- ✅ **4.** `apps/api`: `bun:test` harness (`apps/api/test/health.test.ts`)
- ✅ **5.** `e2e/.env.example` + `apps/web/.env.test` (gitignored) — see [e2e-test-database.md](../testing/e2e-test-database.md)

### Deliverables

✅ Local dev loop: `bun run docker:infra:up` → migrate → seed → `bun dev`  
✅ Auth API + seed users (Admin, Manager, Artisan)  
✅ Email templates + Mailpit capture  
✅ Product package scaffold (`@repo/domain-*` + `@repo/shared`)  
✅ Test infra (Vitest, `bun:test`, `e2e/` workspace)  
⚠️ Production deploy verified on Dokploy — pending first deploy

### Dependencies

None (foundational).

---

## Phase 1: Auth and shell (Weeks 2–4)

> **Status (Aug 2026):** Complete (code). App shell, role nav, reset/invite pages, and API RBAC middleware shipped.

### Goal

Deliver the authenticated app shell with role-based navigation, site switcher placeholder, and API session middleware — ready for Phase 2 hierarchy screens.

### Auth flow

```mermaid
sequenceDiagram
  participant User
  participant Web as apps/web
  participant API as apps/api
  participant Auth as Better Auth

  User->>Web: POST /login form
  Web->>Auth: POST /api/auth/sign-in/email
  Auth->>API: Set session cookie
  API-->>Web: 200 authenticated
  Web-->>User: Redirect to role home
```

### Backend tasks

- ✅ **1.** Better Auth session cookies with `CLIENT_ORIGIN` CORS credentials
- ✅ **2.** Password reset email via `sendResetPassword` + `PasswordResetEmail` template
- ✅ **3.** Organization invitation email via `sendInvitationEmail` + `InvitationEmail` template
- ✅ **4.** API auth middleware: `requireSession`, `requireAppRole("ADMIN" | "MANAGER" | "ARTISAN")` in `apps/api/src/lib/auth-middleware.ts`
- ✅ **5.** Expose `appRole` on session/user for web RBAC — `inferAdditionalFields` in [`apps/web/src/lib/auth-client.ts`](../../apps/web/src/lib/auth-client.ts)
- ✅ **6.** Role-based route guards on product API stubs (return 403 when role insufficient)

### Frontend tasks

- ✅ **1.** Login page with React Hook Form + Zod ([`apps/web/src/components/login-form.tsx`](../../apps/web/src/components/login-form.tsx))
- ✅ **2.** Forgot-password page ([`apps/web/src/pages/forgot-password-page.tsx`](../../apps/web/src/pages/forgot-password-page.tsx))
- ✅ **3.** Reset-password page — wire to Better Auth reset flow
- ✅ **4.** Accept-invitation page at `/accept-invitation/:id`
- ✅ **5.** `ProtectedRoute` — redirect unauthenticated to `/login`
- ✅ **6.** Install **sidebar-07** block from shadcn into `apps/web` (or reuse from `@repo/ui` if pre-added)
- ✅ **7.** `AppShell` layout: `SidebarProvider`, collapsible sidebar, header with sync badge placeholder
- ✅ **8.** **Site Switcher** (`TeamSwitcher` pattern): list sites (empty state until Phase 2), `+ Add Mining Site` for Admin
- ✅ **9.** Role-based sidebar nav items per [system-architecture.md § Role-specific sidebar nav](./system-architecture.md):
  - **Site Operations** (Admin + Manager): Site Dashboard, Mining Sites (`/operations/mining-sites` read-only), Flotation Circuits, Damage Review, Reports, AI Analysis (when enabled)
  - **Platform Administration** (Admin full; Manager subset): Mining Sites Setup (`/admin/mining-sites`), Users & Access, Audit Logs (Manager scoped by site overlap); Admin-only: Platform Overview, AI Settings, Notifications, System Settings
  - **Field Work** (Artisan): Shift Assignments, Offline Sync, Inspection History
  - Site detail split: `/sites/:id` operations view (read-only); `/admin/mining-sites/:id` hierarchy config
  - User avatars auto-assigned from placeholder pool on seed/invite; `AvatarImage` in nav and users table
  - Skeleton loading states on all data-fetching pages (no text-only loaders)
  - PWA icons refreshed from ConMon brand artwork (`apps/web/public/icon-*.png`)
- ✅ **10.** Role home redirect: `/` → `/admin/overview` | `/manager/dashboard` | `/artisan/assignments` based on `appRole` (Admin overview implemented; Manager/Artisan home pages still placeholders)
- ✅ **11.** User menu in sidebar footer: name, email, sign out
- ✅ **12.** `ThemeToggle` in header or user menu

### Testing tasks

- ✅ **1.** Unit: Zod login schema in `@repo/domain-*` + `@repo/shared`; API `auth-middleware` returns 403 for wrong `appRole`
- ✅ **2.** Component: `login-form.test.tsx` — validation errors, auth error alert; `ProtectedRoute` redirect to `/login`
- ✅ **3.** E2E smoke: login as seeded Admin → sees app shell — [`e2e/tests/auth-login.spec.ts`](../../e2e/tests/auth-login.spec.ts) (Phase 6 journey #1)

### Deliverables

✅ Email/password sign-in with session  
✅ Protected routes  
✅ sidebar-07 app shell with role-based nav  
✅ Site switcher (UI only; data in Phase 2)  
✅ Accept-invitation + reset-password complete flows  
✅ API RBAC middleware

### Dependencies

- Phase 0 complete (auth, seed, Docker).

---

## Phase 2: Site hierarchy and assignments (Weeks 4–7)

> **Status:** Complete (code). Decisions: [plans/site-hierarchy/](../../plans/site-hierarchy/).

### Goal

Admin and permitted Managers configure mining sites, sections, flotation cells, component templates, user roles, and artisan assignments. All hierarchy writes go through REST; PowerSync replicates hierarchy read models to clients for offline field work.

### Hierarchy CRUD flow

```mermaid
sequenceDiagram
  participant Admin
  participant Web as apps/web
  participant API as apps/api
  participant DB as PostgreSQL

  Admin->>Web: + Add Mining Site
  Web->>API: POST /api/sites
  API->>DB: INSERT site
  API-->>Web: site
  Admin->>Web: + Add Section modal
  Web->>API: POST /api/sites/:id/sections
  Admin->>Web: Section tab → + Flotation Cell
  Web->>API: POST .../cells
  Admin->>Web: Assign artisans
  Web->>API: POST /api/assignments
```

### Backend tasks

- ✅ **1.** Prisma models: `Site`, `Section`, `FlotationCell`, `ComponentTemplate`, `UserSiteAssignment`, `User.canCreateSites`
- ✅ **2.** Migration + indexes (`siteId`, `sectionId`, `organizationId`)
- ✅ **3.** Scaffold `@repo/domain-*` + `@repo/shared`: Zod schemas for all Phase 2 entities + create/update DTOs
- ✅ **4.** `GET/POST /api/sites` + `GET/PATCH/DELETE /api/sites/:siteId`
- ✅ **5.** Section CRUD under `/api/sites/:siteId/sections`
- ✅ **6.** Cell CRUD under sections + `GET/PATCH/DELETE /api/cells/:cellId`
- ✅ **7.** Component template CRUD + `PATCH .../components/reorder`
- ✅ **8.** Assignment CRUD `/api/assignments`
- ✅ **9.** User list + patch `appRole`, `canCreateSites` — `/api/users`
- ✅ **10.** RBAC on all routes per permissions table in [system-architecture.md](./system-architecture.md)
- ✅ **11.** Product seed from [Floatation Cells Heat Map.csv](./reference-files/Floatation%20Cells%20Heat%20Map.csv):
  - ✅ **11.1.** 12 default `ComponentTemplate` rows per site (CSV named columns; “14” was a typo)
  - ✅ **11.2.** Sections A SECTION, B SECTION (and others in CSV)
  - ✅ **11.3.** Flotation cells with sample data — **deduplicate** duplicate rows (e.g. `440FT30-4`, `440FT06-1`)
  - ✅ **11.4.** Cell types: Standard Cell, Mechanical Cell, Pneumatic Cell

### Frontend tasks

- ✅ **1.** Site page `/sites/:siteId` — **Section tabs** (`Tabs`): one tab per section, `(i)` tooltip from description
- ✅ **2.** **+ Add Section** modal (`Dialog`): Section Name, Section Description
- ✅ **3.** **Cell cards grid** within active section tab:
  - ✅ **3.1.** Search `Input` + filter `Select` (cell type)
  - ✅ **3.2.** **+ Flotation Cell** button → modal: Cell Name, Cell Type, Assigned To (artisans multi-select), Description, optional image
  - ✅ **3.3.** **Cell card:** image left, Cell No, Cell Type, Last Inspection Date (placeholder until Phase 3), Edit + View/Inspect buttons
- ✅ **4.** Site Switcher: load sites from `GET /api/sites`; switch updates route context
- ✅ **5.** **+ Add Mining Site** in switcher (Admin / Manager with `canCreateSites`)
- ✅ **6.** Component template admin UI: list, add, remove, up/down reorder
- ✅ **7.** **Users & Access** page `/admin/users`: table, invite dialog (Better Auth org invite), role select, action column (view/archive/revoke), status filter
- ✅ **8.** **User profile** page `/admin/users/:userId`: profile card, site managers, recent work table with search/filters, lifecycle actions
- ✅ **8.** Artisan assignment UI on cell modal or dedicated assignments view — priority queue at `/artisan/assignments` and `/manager/assignments`
- ✅ **9.** **Back navigation** on all drill-down pages (breadcrumb or back button)
- ✅ **10.** Manager permission toggle `canCreateSites` on user edit (Admin only)

### Testing tasks

- ✅ **1.** Unit: Zod DTOs for Site/Section/Cell/Component/Assignment; route handler tests per endpoint group (mock `@repo/database`)
- ✅ **2.** Component: site page empty state; Add Section modal validation; cell card renders Last Inspection placeholder
- ✅ **3.** E2E: admin CRUD journey stub — full suite in Phase 6 (journey #2)

### Deliverables

✅ Full site → section → cell hierarchy CRUD  
✅ 12-component template per site with reorder  
✅ User invite + role assignment  
✅ Artisan assignments scoped to site / section / cell  
✅ Seed data matching reference CSV (deduplicated)

### Dependencies

- Phase 1 (auth shell, RBAC middleware).

---

## Phase 3: PowerSync PWA and inspection capture (Weeks 7–11)

> **Status:** Shipped (code + E2E journey #3).

### Goal

Offline-first inspection capture: PowerSync sync, PWA service worker, full-width inspection sheet with toggle scores and photo capture, MinIO presigned uploads, breakdown workflow.

### Inspection capture flow

```mermaid
sequenceDiagram
  participant Artisan
  participant PWA as apps/web
  participant PS as PowerSync SQLite
  participant API as apps/api
  participant PG as PostgreSQL
  participant MinIO as MinIO

  Artisan->>PWA: + New Inspection Sheet
  loop Auto-save DRAFT
    Artisan->>PWA: Score component / photo
    PWA->>PS: Write local SQLite
  end
  Artisan->>PWA: Submit
  PWA->>PWA: Validate scores + photos if score lte 2
  PWA->>PS: status SUBMITTED
  PS->>API: POST /api/powersync/upload
  API->>PG: Prisma transaction
  PWA->>API: POST /api/media/presign
  PWA->>MinIO: PUT photo
  API-->>PWA: Sync complete
```

### Backend tasks

- ✅ **1.** Prisma models: `Inspection`, `InspectionItem`, `InspectionPhoto`, `BreakdownReport`
- ✅ **2.** PowerSync Service config (`powersync/config.yaml` + `sync-rules.yaml`) — org + site scoping; exclude `embedding` columns
- ✅ **3.** `POST /api/powersync/upload` — validate session, apply mutation batch in transaction
- ✅ **4.** `POST /api/media/presign` — MinIO presigned PUT (~250 KB WebP target)
- ✅ **5.** `POST /api/breakdown-reports` — fields from [Email.csv](./reference-files/Email.csv)
- ✅ **6.** On SUBMITTED inspection: enqueue pg-boss `send-manager-alert` (if rules match)
- ✅ **7.** Zod schemas in core for inspection items, photos, breakdown

### Frontend tasks

- ✅ **1.** `vite-plugin-pwa`: service worker, manifest, offline app shell (cache JS/CSS/WASM), maskable icons, install banner, SW update toast, expanded Workbox runtime caching
- ✅ **2.** PowerSync Web SDK: connect to local sync service `:8080`, schema mirror
- ✅ **3.** **Network sync status badge** in header: Online & Synced | Syncing (N pending) | Offline Mode (N queued)
- ✅ **4.** Cell detail `/sites/:siteId/cells/:cellId` — **inspections datatable** (TanStack Table + shadcn)
- ✅ **5.** **+ New Inspection** → full-width `Sheet`
- ✅ **6.** Component cards: vertical stack, `ToggleGroup` scores, legend on select
- ✅ **7.** Score ≤ 2: expand photo capture (`capture="environment"`) + notes `Textarea`
- ✅ **8.** Auto-save DRAFT on every change to PowerSync SQLite
- ✅ **9.** Footer: **Save Draft** (confirm toast) | **Submit** (validate + SUBMITTED)
- ✅ **10.** Photo compression to WebP client-side before local storage
- ✅ **11.** Presigned upload when online; purge local blob after MinIO confirms
- ✅ **12.** **Breakdown/incident** form (separate from routine inspection) — link cell/component
- ✅ **13.** Artisan routes: `/artisan/assignments`, `/artisan/sync`, `/artisan/history`
  - **Sync UI pass:** `/artisan/sync` — `useSyncStatus` + `ps_crud` humanization, signal lamp, KPI cards, searchable/filterable upload queue table, Admin collapsible diagnostics
  - **History quality pass:** `/artisan/history` — Ledger Table layout; Date → Cell No. → Status column order, status badges, site/section context, worst-score chip, search + status filters, Continue / View scores actions
- ✅ **14.** Drafts visible only to owning artisan; managers see SUBMITTED only

### Testing tasks

- ✅ **1.** Unit: inspection item validation (score 1–2 requires photo); `powersync-upload` handler transaction mock; presign request schema
- ✅ **2.** Component: inspection sheet toggle groups; score ≤ 2 expands photo field; submit disabled until valid; mock PowerSync client for offline states
- ✅ **3.** E2E: artisan submit flow with photo when score ≤ 2 — [`e2e/tests/01-artisan-inspection.spec.ts`](../../e2e/tests/01-artisan-inspection.spec.ts) (Phase 6 journey #3)

### Deliverables

✅ Offline-capable inspection sheet with auto-save and submit  
✅ PowerSync sync to Postgres via upload handler  
✅ Photo capture + MinIO storage  
✅ Breakdown report workflow  
✅ [project-user-flows.md § Artisan](./project-user-flows.md) **Shipped**

### Dependencies

- Phase 2 (hierarchy data to sync).

---

## Phase 4: Manager analytics and notifications (Weeks 11–14)

> **Status:** Complete (code). Decisions: [plans/analytics/](../../plans/analytics/).

### Goal

Manager dashboard with heat map, analytics pivots, CSV/PDF export, configurable email notifications, and damage review queue.

### Email alert flow

```mermaid
sequenceDiagram
  participant API as apps/api
  participant Boss as pg-boss
  participant Mail as Nodemailer
  participant Manager

  API->>Boss: enqueue send-manager-alert
  Boss->>Boss: Check SiteNotificationSetting
  Boss->>Mail: inspection-alert or breakdown-alert template
  Mail->>Manager: Email to configured recipients
```

### Backend tasks

- ✅ **1.** `SiteNotificationSetting` model + defaults (critical on, breakdown on, every inspection off)
- ✅ **2.** `GET/PUT /api/sites/:siteId/notification-settings`
- ✅ **3.** pg-boss initialized in `apps/api` (`lib/pg-boss.ts`, graceful shutdown)
- ✅ **4.** Worker `send-manager-alert` — uses `inspection-alert.tsx` / `breakdown-alert.tsx` templates
- ✅ **5.** Worker `process-inspection-image` — compress, thumbnail, final MinIO URL

### Frontend tasks

- ✅ **1.** **Site Dashboard** `/manager/dashboard`: KPI cards (plant health %, critical alerts, shift completion)
- ✅ **2.** **Heat map:** section grid; cell color = worst score from latest SUBMITTED inspection
- ✅ **3.** **Analytics pivots:** section × condition counts — target layout from [Example of Analytics.csv](./reference-files/Example%20of%20Analytics.csv)
- ✅ **4.** Component wear distribution bar chart (`Chart` from shadcn/recharts)
- ✅ **5.** Inspections table: legend-colored component columns (match heat map CSV layout)
- ✅ **6.** **Export CSV** — client-side from TanStack Table data (PowerSync query)
- ✅ **6b.** **Export Excel** — client-side `.xlsx` with heat-map score colors + legend sheet
- ✅ **7.** **Export PDF** — client-side (jsPDF + autoTable)
- ✅ **8.** **Damage Review Queue** `/manager/damage-review` — photos where any score ≤ 2
- ✅ **9.** Notification settings UI `/admin/notifications`
- ✅ **10.** Manager flow in [project-user-flows.md](./project-user-flows.md) **Shipped**

### Testing tasks

- ✅ **1.** Unit: heat map color = min score helper; analytics pivot aggregation (pure functions in `@repo/domain-*` + `@repo/shared`)
- ✅ **2.** Component: dashboard KPI skeleton/loaded states; export button triggers download (mock table data); page-level `Skeleton` components replace text loading across admin, manager, and artisan routes
- ✅ **3.** E2E: manager export smoke — [`e2e/tests/manager-export.spec.ts`](../../e2e/tests/manager-export.spec.ts) (Phase 6 journey #4)

### Deliverables

✅ Heat map + KPI dashboard  
✅ Analytics pivot matching reference CSV  
✅ Client-side CSV/PDF export  
✅ Configurable email notifications (Mailpit in dev)  
✅ Damage review queue

### Dependencies

- Phase 3 (SUBMITTED inspections + photos).

---

## Phase 5: Background jobs and AI (Weeks 14–17)

> **Status:** Complete (code). **Required for MVP launch; `aiEnabled` defaults to `false`.** Decisions: [plans/ai-analysis/](../../plans/ai-analysis/).

### Goal

Ship pg-boss embedding pipeline and Mastra AI Analysis page. Feature is dormant until Admin/Manager activates AI.

### AI activation state machine

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> QUEUED: Admin/Manager activate run now or schedule
    QUEUED --> PROCESSING: batch-vectorize-org worker
    PROCESSING --> COMPLETED: all embeddings written
    COMPLETED --> IDLE: aiEnabled true
    note right of COMPLETED: AI Analysis nav unlocked
```

### Backend tasks

- ✅ **1.** `OrganizationAiSetting` model — `aiEnabled` default `false`, `vectorizationStatus`, `lastVectorizedAt`
- ✅ **2.** `GET/PUT /api/ai/settings`, `POST /api/ai/activate`
- ✅ **3.** Worker `generate-embedding` — OpenAI embed on new SUBMITTED inspection when `aiEnabled`
- ✅ **4.** Worker `batch-vectorize-org` — backfill NULL embeddings; set `aiEnabled=true` on completion
- ✅ **5.** Mastra in `apps/api/mastra/`: analysis agent with SQL aggregate tool + pgvector RAG tool
- ✅ **6.** `POST /api/ai/query` — natural language + date range + section filters
- ✅ **7.** pgvector writes via `$executeRaw` — never sync to clients

### Frontend tasks

- ✅ **1.** **AI Settings** page `/admin/ai` — activation toggle, run now, schedule off-peak
- ✅ **2.** Show `vectorizationStatus` badge: IDLE | QUEUED | PROCESSING | COMPLETED
- ✅ **3.** **AI Analysis** `/manager/ai` — chat UI, date range, section filter
- ✅ **4.** Sidebar **AI Analysis** nav item — **hidden** unless `aiEnabled === true`
- ✅ **5.** Loading / empty states when AI off: "Activate AI in settings to enable analysis"

### Testing tasks

- ✅ **1.** Unit: `aiEnabled` gate middleware; activation state transitions (`IDLE` → `QUEUED` → `PROCESSING` → `COMPLETED`)
- ⚠️ **2.** Component: AI nav hidden when `aiEnabled=false`; settings page shows `vectorizationStatus` badge
- ✅ **3.** E2E: optional AI query smoke when enabled — page-load always runs in CI; full NL query when `OPENAI_API_KEY` is set — [`e2e/tests/ai-query.spec.ts`](../../e2e/tests/ai-query.spec.ts)

### Deliverables

✅ AI activation UI + state machine  
✅ Embedding workers (real-time + batch)  
✅ Mastra NL query with SQL + RAG  
✅ Nav gated by `aiEnabled` — **default off at launch**

### Dependencies

- Phase 3–4 (inspection data in Postgres).

---

## Phase 6: Hardening and deploy (Weeks 17–19)

> **Status:** Shipped (code). Dokploy development + production smoke verification remain operator tasks on VPS.

### Goal

Production-ready deploy, E2E tests, security review, and on-call runbook.

### Backend tasks

- ✅ **1.** Security review: auth cookies, upload handler validation, presigned URL expiry, RBAC on all routes — [production-checklist.md](../security/production-checklist.md)
- ✅ **2.** Rate limiting on `/api/powersync/upload` and `/api/ai/query` (optional) — [`apps/api/src/lib/rate-limit.ts`](../../apps/api/src/lib/rate-limit.ts)
- ✅ **3.** Storage quota warning hook (optional) — [`apps/api/src/lib/storage-quota.ts`](../../apps/api/src/lib/storage-quota.ts)
- ✅ **4.** Production env validation on API startup (`BETTER_AUTH_SECRET`, `DATABASE_URL`) — [`apps/api/src/lib/validate-env.ts`](../../apps/api/src/lib/validate-env.ts)

### Frontend tasks

- ✅ **1.** Playwright E2E: critical journeys 1–4 (auth, hierarchy CRUD, inspection submit, export) — vs `conmon_test` database; tablet viewport (≥ 48×48 touch targets)
- ✅ **2.** Optional journey #5: AI query smoke when `aiEnabled` — [`e2e/tests/ai-query.spec.ts`](../../e2e/tests/ai-query.spec.ts)

### Testing tasks

- ✅ **1.** CI job `test`: `bun test` (unit + component) + Playwright with Postgres service + `bun run e2e:db:setup`
- ✅ **2.** Coverage gate documented only (do not enforce % initially) — E2E journeys 1–4 are the release gate; no % threshold at launch
- ✅ **3.** Deliverable: E2E green in CI on PR

### DevOps tasks

- ✅ **1.** Branches: `development` + `main` + CI gates (lint, typecheck, build, unit, E2E) — **no `staging` branch**
- ⚠️ **2.** Dokploy **development + production** deploy verified — checklists: [dokploy-development-setup.md](../deployment/dokploy-development-setup.md), [dokploy-production-setup.md](../deployment/dokploy-production-setup.md)
- ✅ **3.** `.env.example` complete for all Phase 5–6 vars (`OPENAI_API_KEY`, etc.)
- ✅ **4.** On-call runbook: health check, seed on VPS, log access — [on-call-runbook.md](../deployment/on-call-runbook.md)

### Deliverables

✅ E2E suite green in CI  
⚠️ Development smoke test passed (operator verify on VPS)  
✅ Security checklist signed off — [production-checklist.md](../security/production-checklist.md)  
✅ Runbook documented

### Dependencies

- Phases 0–5 feature-complete.

---

## Phase 7: Mobile (post-MVP)

> **Status:** Not started. See [plans/mobile/README.md](../../plans/mobile/README.md).

### Goal

Expo app mirroring Artisan inspection flows with PowerSync React Native SDK and `@repo/ui-mobile`.

### Tasks (summary)

- ❌ **1.** Expo auth + Bearer tokens (`EXPO_PUBLIC_API_URL`, `mobile://` in `trustedOrigins`)
- ❌ **2.** `@repo/domain-*/api (React Query) and @repo/shared/http` hooks shared with web
- ❌ **3.** PowerSync React Native SDK
- ❌ **4.** Artisan inspection flow on `@repo/ui-mobile`
- ❌ **5.** `messages/*/mobile.json` for tab/screen copy
- ⚠️ **6.** Maestro smoke flow — flows + `testID`s on auth shell; real API auth pending task **1** — [docs/manual/07-maestro-mobile-testing.md](../manual/07-maestro-mobile-testing.md), [plans/mobile/release-pipeline.md](../../plans/mobile/release-pipeline.md)

### Testing tasks

- ⚠️ **1.** Maestro smoke: login + assignment list — `login.yaml`, `assignments.yaml`, auth `testID`s on login shell; wire Better Auth when task **1** ships
- ✅ **2.** Mobile Jest scaffold — `jest-expo` + RTL, `apps/mobile/components/login-screen.test.tsx`, CI `unit-tests` includes `@repo/mobile` — [mobile-unit-testing.md](../testing/mobile-unit-testing.md)
- ✅ **3.** API-only paths remain `bun:test` per [07-maestro-mobile-testing.md](../manual/07-maestro-mobile-testing.md)

### Dependencies

- MVP web Phases 0–6 shipped.

---

## Feature epics (`plans/`)

| Epic                   | Folder                                                                | Status          | Linked phases |
| ---------------------- | --------------------------------------------------------------------- | --------------- | ------------- |
| Inspection capture     | [plans/inspection-capture/](../../plans/inspection-capture/README.md) | Shipped (code)  | Phase 3       |
| Site hierarchy admin   | [plans/site-hierarchy/](../../plans/site-hierarchy/README.md)         | Shipped (code)  | Phase 2       |
| Analytics and heat map | [plans/analytics/](../../plans/analytics/README.md)                   | Shipped (code)  | Phase 4       |
| AI analysis            | [plans/ai-analysis/](../../plans/ai-analysis/README.md)               | Shipped (code)  | Phase 5       |
| Breakdown reports      | [plans/breakdown/](../../plans/breakdown/README.md)                   | Shipped (code)  | Phase 3       |
| Mobile release         | [plans/mobile/](../../plans/mobile/README.md)                         | Scaffold exists | Phase 7       |

**Workflow:** When a decision is locked (e.g. export library choice, PowerSync conflict resolution), create `plans/<slug>/` from [\_feature-template](../../plans/_feature-template/README.md), add ADR to `decisions.md`, and link from this document.

---

## Environment variables

```bash
# Database
DATABASE_URL=postgresql://...

# API
PORT=3000
NODE_ENV=development|production

# Auth
BETTER_AUTH_SECRET=...
BETTER_AUTH_URL=http://localhost:3000
CLIENT_ORIGIN=http://localhost:5173

# MinIO
MINIO_ENDPOINT=localhost
MINIO_PORT=9000
MINIO_ACCESS_KEY=...
MINIO_SECRET_KEY=...
MINIO_BUCKET_NAME=conmon-inspections
MINIO_REGION=us-east-1
MINIO_USE_SSL=false
MINIO_FORCE_PATH_STYLE=true

# Email
SMTP_HOST=localhost
SMTP_PORT=1025
SMTP_SECURE=false
EMAIL_FROM="ConMon <noreply@mydomain.com>"

# Seed (dev / first deploy only)
SEED_ADMIN_EMAIL=admin@admin.com
SEED_ADMIN_PASSWORD=...

# AI (Phase 5)
OPENAI_API_KEY=...

# PowerSync (Phase 3)
POWERSYNC_URL=http://localhost:8080
```

Full list: [`.env.example`](../../.env.example), [deployment.md](./deployment.md).

---

## Success criteria (MVP launch)

| #   | Criterion                                                   | Status             |
| --- | ----------------------------------------------------------- | ------------------ |
| 1   | Phases 0–6 complete                                         | ⚠️                 |
| 2   | Admin can configure site hierarchy + users                  | ✅                 |
| 3   | Artisan offline inspection submit syncs to Postgres         | ✅                 |
| 4   | Manager heat map + analytics + export                       | ✅                 |
| 5   | Email alerts for critical scores + breakdown (configurable) | ✅                 |
| 6   | AI shipped but **disabled by default**; activation works    | ✅                 |
| 7   | `GET /api/health` on production; Dokploy deploy             | ⚠️ CI + VPS verify |
| 8   | Unit + component tests run in CI for touched workspaces     | ✅                 |
| 9   | Playwright E2E journeys 1–4 green; uses `conmon_test` only  | ✅                 |
| 10  | Security review: auth, upload, presigned URLs, RBAC         | ✅                 |
| 11  | Tablet-first UI; touch targets ≥ 48×48 px                   | ✅                 |

---

## Notes and considerations

1. **Single-tenant org** per deployment — not multi-customer SaaS in v1.
2. **No Convex** — Postgres + Express + PowerSync only.
3. **Reference CSVs** in [reference-files/](./reference-files/) are spec sources for seed and analytics — not runtime imports.
4. **Reception role** from [ConMon Spec.csv](./reference-files/ConMon%20Spec.csv) maps to **Artisan** in MVP.
5. **Duplicate cells** in heat map CSV — seed script must deduplicate.
6. **Update task icons** in this document when completing work (✅ / ⚠️ / ❌) — agents and developers should keep status current.
7. After editing paired AI docs, run `bun run sync:ai-docs`.

---

## Related

- [project-scope.md](./project-scope.md)
- [system-architecture.md](./system-architecture.md)
- [project-user-flows.md](./project-user-flows.md)
- [domain-driven-architecture/README.md](../domain-driven-architecture/README.md)
- [plans/README.md](../../plans/README.md)
