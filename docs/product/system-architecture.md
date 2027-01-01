# ConMon — system architecture

> **Agent-facing blueprint** for ConMon (Condition Monitoring). Product orientation: [project-summary.md](./project-summary.md). Phased delivery: [project-implementation-plan.md](./project-implementation-plan.md).

**Monorepo dependency tiers** (apps → features → domains → platform, ESLint boundaries): [ARCHITECTURE.md](../../ARCHITECTURE.md). This document covers **product/runtime** — PowerSync, roles, deployments, and feature behavior.

## Executive summary

ConMon is an **offline-first, AI-ready Progressive Web Application (PWA)** for flotation plant condition monitoring. Field **Artisans** capture component health scores on rugged tablets; **Managers** review heat maps, analytics, and exports; **Admins** configure sites, hierarchy, users, notifications, and AI activation.

**Design principles:**

- Tablet-first UI with large touch targets (≥ 48×48 px), high contrast; **light mode default** with System / Light / Dark toggle
- **Segmented score toggles** (not dropdowns) for fast field entry
- **Offline-first** via PowerSync Web SDK + PWA service worker
- **Separate workflows** for routine inspections vs breakdown/incident reports
- Schema is **AI-ready** (pgvector) from day one; embeddings run only when Admin/Manager activates AI

---

## Technology stack

| Layer                     | Technology                                                                                  | Location                          |
| ------------------------- | ------------------------------------------------------------------------------------------- | --------------------------------- |
| Runtime / package manager | Bun                                                                                         | root                              |
| Monorepo                  | Turborepo                                                                                   | `turbo.json`                      |
| Web UI                    | React 18 + Vite PWA                                                                         | `apps/web`                        |
| UI components             | Tailwind CSS v4 + shadcn/ui (sidebar-07)                                                    | `@repo/ui`                        |
| Offline DB (client)       | PowerSync Web SDK (`@powersync/web`)                                                        | `apps/web`                        |
| App shell offline         | `vite-plugin-pwa` (Workbox)                                                                 | `apps/web`                        |
| API                       | **Express**                                                                                 | `apps/api`                        |
| ORM                       | Prisma                                                                                      | `@repo/database`                  |
| Database                  | PostgreSQL 16 + **pgvector**                                                                | Docker / production               |
| Sync service              | PowerSync Service                                                                           | Docker `:8080`                    |
| Auth                      | Better Auth — **email/password** + **organization** + **admin** plugins (single-tenant org) | `@repo/auth` → `apps/api`         |
| Email templates           | **React Email** in `@repo/email` + Nodemailer                                               | `@repo/email`, `@repo/auth`       |
| Email (prod)              | SMTP `mail.mydomain.com:465` from `noreply@mydomain.com`                   | Dokploy env                       |
| Email (dev)               | Nodemailer → Mailpit                                                                        | Docker `:8025`                    |
| Object storage            | MinIO (S3-compatible)                                                                       | Docker `:9000`                    |
| Job queue                 | pg-boss                                                                                     | `apps/api` + worker               |
| AI orchestration          | Mastra                                                                                      | `apps/api`                        |
| Domain logic              | Zod schemas, headless hooks                                                                 | `@repo/domain-*` + `@repo/shared` |
| Client state / forms      | Zustand + React Hook Form + Zod                                                             | `apps/web` + `@repo/domain-*`     |
| Tables                    | TanStack Table (presentation over PowerSync SQLite)                                         | `apps/web`                        |
| Mobile (post-MVP)         | Expo + Uniwind                                                                              | `apps/mobile`                     |

**TanStack Table** is presentation-only — it works offline when fed from PowerSync SQLite queries.

---

## System diagram

```mermaid
flowchart TB
  subgraph client [Web PWA]
    SW[Service Worker / vite-plugin-pwa]
    PSClient[PowerSync Web SDK / SQLite]
    UI[React + ShadCN sidebar-07]
  end

  subgraph docker [Docker Compose Dev]
    PG[(PostgreSQL + pgvector)]
    PSvc[PowerSync Service]
    MinIO[MinIO]
    Mailpit[Mailpit]
  end

  subgraph host [Host / apps]
    API[apps/api Express]
    Worker[pg-boss + Mastra worker]
  end

  UI --> PSClient
  SW --> UI
  PSClient <-->|sync| PSvc
  PSvc --> PG
  API --> PG
  Worker --> PG
  API --> MinIO
  API --> Mailpit
  PSClient -->|upload mutations| API
```

### Data flow: Prisma + PowerSync + pgvector

PowerSync and Prisma coexist by **separation of concerns**:

1. **Prisma** (server): migrations, seeds, auth, business logic, vector writes via raw SQL
2. **PowerSync Service**: reads Postgres WAL (logical replication); pushes rows to client SQLite
3. **PowerSync Client**: offline writes to local SQLite; uploads mutations to Express when online
4. **Express upload handler**: validates auth, applies changes via Prisma transactions
5. **pgvector embeddings**: server-only; **never synced** to clients

---

## Tenancy & hierarchy

**Not multi-customer SaaS (yet).** Better Auth **Organizations** plugin configured as **single-tenant** per deployment (the inspection/maintenance company).

```
Organization (single tenant)
 └── Site (mining plant — sidebar TeamSwitcher)
      └── Section (e.g. "A SECTION", "B SECTION" — tabs)
           └── FlotationCell (e.g. "438FT02-3")
                └── Inspection (dated record with component scores)
                     └── InspectionItem (per component score)
```

**Component catalog:** site-level template (14 default components seeded from reference CSV). Admin/Manager can add/remove/reorder components per site.

**Cell types:** `Standard Cell` (default), `Mechanical Cell`, `Pneumatic Cell`.

---

## Roles & permissions

| Capability                              |    Admin    |     Manager     | Artisan |
| --------------------------------------- | :---------: | :-------------: | :-----: |
| Platform / org settings                 |     ✅      |       ❌        |   ❌    |
| Create mining sites                     |     ✅      | ✅ if permitted |   ❌    |
| Manage sections / cells / components    |     ✅      | ✅ if permitted |   ❌    |
| Invite / manage users                   |     ✅      |  ✅ (artisans)  |   ❌    |
| Assign artisans (site / section / cell) |     ✅      |       ✅        |   ❌    |
| Configure email rules per site          |     ✅      |       ✅        |   ❌    |
| Activate AI / batch vectorize           |     ✅      |       ✅        |   ❌    |
| Capture inspections                     |     ✅      |      View       |   ✅    |
| View analytics / heat map               |     ✅      |       ✅        |   ❌    |
| AI Analysis (NL queries)                | ✅ if AI on |   ✅ if AI on   |   ❌    |
| Export CSV / PDF                        |     ✅      |       ✅        |   ❌    |
| Breakdown / incident reports            |     ✅      |       ✅        |   ✅    |

---

## Condition score scale

From [Components Condition Legend.csv](./reference-files/Components%20Condition%20Legend.csv):

| Score | Label                                              | UI color (selected) | Photo required |
| ----- | -------------------------------------------------- | ------------------- | -------------- |
| 1     | Severely damaged                                   | Red                 | **Yes**        |
| 2     | Component defected: long term replacement required | Orange              | **Yes**        |
| 3     | Condition to be monitored                          | Yellow              | No             |
| 4     | Condition adequate                                 | Green               | No             |
| 5     | Not inspected or not applicable                    | Gray                | No             |
| 6     | Not applicable                                     | Gray                | No             |

**UI:** 5-segment toggle `[1] [2] [3] [4] [5/NA]` — button 5 maps to score 5 or 6 in storage.

**Heat map cell color:** latest **SUBMITTED** inspection per cell; color = **worst (minimum) component score**.

---

## Domain model (Prisma overview)

Planned entities in `@repo/database`:

| Model                     | Purpose                                                                  |
| ------------------------- | ------------------------------------------------------------------------ |
| `User`                    | Auth user with role (ADMIN, MANAGER, ARTISAN)                            |
| `Site`                    | Mining plant under organization                                          |
| `Section`                 | Plant section (name, description for tooltip)                            |
| `FlotationCell`           | Cell number, type, description, image, assigned artisans                 |
| `ComponentTemplate`       | Site-level inspectable component list (order, name)                      |
| `Inspection`              | One cell inspection session (date, status, artisan, optional embedding)  |
| `InspectionItem`          | Per-component score + notes                                              |
| `InspectionPhoto`         | MinIO key / URL linked to inspection + component                         |
| `BreakdownReport`         | Separate incident/breakdown record (linked to cell/component/inspection) |
| `UserSiteAssignment`      | Artisan assignment scope: site, section, or cell                         |
| `SiteNotificationSetting` | Per-site email trigger rules (configurable)                              |
| `OrganizationAiSetting`   | `aiEnabled`, `vectorizationStatus`, `lastVectorizedAt`                   |

**pgvector column:** `Inspection.embedding` as `Unsupported("vector(1536)")?` — populated via `$executeRaw` in pg-boss worker. Excluded from PowerSync sync rules.

---

## Inspection workflow

### Draft vs submit

| Action                | Behavior                                                                                                               |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| **Auto-save**         | Every change persists to PowerSync SQLite with `status=DRAFT`                                                          |
| **Save Draft** button | Confirms auto-save to artisan (no server email)                                                                        |
| **Submit**            | Validates all scores + mandatory photos (score ≤ 2); sets `status=SUBMITTED`; syncs to Postgres; enqueues pg-boss jobs |

Drafts are visible only to the owning artisan. Manager dashboards show **SUBMITTED** inspections only.

### Breakdown / incident (separate workflow)

Linked optionally to cell, component, and originating inspection. Captures fields from [Email.csv](./reference-files/Email.csv):

- Breakdown type, description, start/end time
- Fitter artisan, spare availability
- Before/after photos
- Triggers its own manager notification (per site rules)

---

## UI information architecture

```mermaid
flowchart TD
  Switcher[Site Switcher sidebar-07] --> SectionTabs[Section Tabs]
  SectionTabs --> CellGrid[Cell Cards grid]
  CellGrid --> CellDetail[Cell detail: inspections table]
  CellDetail --> NewSheet["+ New Inspection full-width Sheet"]
  NewSheet --> AutoSave[Auto-save DRAFT]
  NewSheet --> Submit[Submit SUBMITTED]
  CellGrid --> Modals[Modals: Add Section / Add Cell]
```

### Site switcher (sidebar-07 TeamSwitcher)

- Shows active mining site
- Admin / permitted Manager: **+ Add Mining Site**
- Switching site updates all sidebar nav and scoped data

### Section tabs

- One tab per section (ShadCN Tabs)
- Section name + info `(i)` tooltip from description
- **+ Add Section** modal: Section Name, Section Description

### Cell grid (within section tab)

- Search input + dropdown filters + **+ Flotation Cell** button
- **Add Cell modal:** Cell Name, Cell Type, Assigned To (artisans), Description, optional image
- **Cell card:** image left, Cell No, Cell Type, Last Inspection Date, edit + view/inspect buttons

### Cell detail → inspections table

- Back button to cell grid
- Search + filters + **+ New Inspection** in toolbar row
- ShadCN DataTable: Inspection Date, Section, Cell No, Cell Type, then dynamic component columns with **legend color cells**
- Export **CSV** and **PDF**

### New Inspection sheet

- Full-width ShadCN Sheet with close button
- Vertical stack of component cards
- ShadCN Toggle Group per component (legend text shown on select)
- Score ≤ 2 expands inline photo capture + notes
- Footer: **Save Draft** (left, confirms auto-save) | **Submit** (right)

### Role-specific sidebar nav

**Admin:** Platform Overview, Site & Hierarchy Config, Users & Access, AI & Notification Settings, Audit Logs, System Settings

**Manager:** Site Dashboard (heat map), Flotation Circuits, Damage Review Queue, Reports & Exports, AI Analysis (when enabled)

**Artisan:** Shift Assignments, New Inspection, Offline Sync Queue, Inspection History

---

## Authentication (Better Auth)

| Plugin                      | Include  | Purpose                                                      |
| --------------------------- | -------- | ------------------------------------------------------------ |
| `emailAndPassword`          | Yes      | Sign-in for all roles                                        |
| `organization`              | Yes      | Single org, invitations, `sendInvitationEmail` → React Email |
| `admin`                     | Yes      | Create/ban users; platform admin operations                  |
| `better-invite` (community) | **No**   | Redundant with organization invitations                      |
| `twoFactor` / `passkey`     | No (MVP) | Post-launch                                                  |

**Role mapping:**

- `User.appRole` — ConMon RBAC: `ADMIN`, `MANAGER`, `ARTISAN`
- `User.role` — Better Auth admin plugin: `admin` | `user`
- `Member.role` — Org plugin: `owner` | `admin` | `member`

Seeded users (env-driven, see `.env.example`):

| User    | Email (default)       | appRole | Org role |
| ------- | --------------------- | ------- | -------- |
| Admin   | `admin@admin.com`     | ADMIN   | owner    |
| Manager | `manager@manager.com` | MANAGER | admin    |
| Artisan | `artisan@artisan.com` | ARTISAN | member   |

```bash
bun run seed              # Idempotent — creates org + 3 users
bun run seed:admin-only   # Removes Manager + Artisan; keeps Admin
```

### PowerSync authentication (JWT bridge)

Better Auth session cookies authenticate REST calls to Express. PowerSync runs as a **separate service** (`:8080`) and cannot read those cookies — the PWA presents a **signed JWT** instead.

| Step | Component           | Mechanism                                                                                                                       |
| ---- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| 1    | PWA → Express       | `GET /api/powersync/token` with session cookie                                                                                  |
| 2    | Express             | [`signPowerSyncToken`](../../apps/api/src/lib/powersync-jwt.ts) — RS256 JWT with `sub` (user id), `app_role`, `organization_id` |
| 3    | PWA → PowerSync     | Opens sync stream with JWT + `endpoint` from token                                                                              |
| 4    | PowerSync → Express | Fetches JWKS from `PS_JWKS_URI` (`GET /api/powersync/keys`) to verify signature                                                 |
| 5    | PowerSync           | Applies [`powersync/sync-rules.yaml`](../../powersync/sync-rules.yaml) — `request.user_id()` scopes replicated rows             |

```mermaid
flowchart LR
  subgraph express_only [Express_only]
    PemPrivate["Private PEM\n(importPKCS8)"]
    SignOp[SignJWT_RS256]
    PemPrivate --> SignOp
  end
  subgraph shared [Derived_public_half]
    JWKS["JWKS\nGET /api/powersync/keys"]
  end
  subgraph powersync_only [PowerSync_only]
    VerifyOp[Verify_signature_and_aud]
  end
  SignOp -->|"JWT"| VerifyOp
  PemPrivate -->|"createPublicKey"| JWKS
  JWKS -->|"PS_JWKS_URI fetch"| VerifyOp
```

The RSA **private key** lives in `POWERSYNC_JWT_PRIVATE_KEY_B64` (PEM as one-line base64) on Express only. PowerSync never reads the PEM — it verifies against the public JWKS. Upload mutations (`POST /api/powersync/upload`) still use the session cookie.

Full auth flow: [powersync-configuration.md § Auth flow](../deployment/powersync-configuration.md#auth-flow). Full PEM lifecycle: [§ What the PEM file is](../deployment/powersync-configuration.md#what-the-pem-file-is-and-what-consumes-it).

---

## Email (React Email + Nodemailer)

Templates in `@repo/email`:

| Template               | Trigger                   |
| ---------------------- | ------------------------- |
| `invitation.tsx`       | Organization invite       |
| `inspection-alert.tsx` | Manager alert (score ≤ 2) |
| `breakdown-alert.tsx`  | Breakdown submitted       |
| `password-reset.tsx`   | Password reset (future)   |

```bash
bun run email:dev   # Preview at http://localhost:3001
```

Production: `noreply@mydomain.com` via `mail.mydomain.com:465`.

---

## Deployment

| Branch            | URL                                    |
| ----------------- | -------------------------------------- |
| `main` / `master` | `https://app.mydomain.com` |
| Marketing         | `https://mydomain.com`     |

Single origin — Express serves PWA + `/api/*`. See [deployment.md](./deployment.md).

---

## Docker Compose (local development)

**Primary dev loop:** infrastructure in Docker; apps on host via `bun dev`.

| Service      | Image                                         | Host ports      | Purpose                             |
| ------------ | --------------------------------------------- | --------------- | ----------------------------------- |
| `db`         | `pgvector/pgvector:pg16`                      | **5434** → 5432 | Primary DB; `wal_level=logical`     |
| `powersync`  | `powersync/powersync-service:latest`          | 8080            | Sync service                        |
| `minio`      | `pgsty/silo` (replaces removed `minio/minio`) | 9000, 9001      | S3 media storage                    |
| `minio-init` | `pgsty/mc`                                    | —               | Creates `conmon-inspections` bucket |
| `mailpit`    | `axllent/mailpit:latest`                      | 1025, 8025      | SMTP capture + web UI               |

Optional containerized app services (`api`, `ai-worker`, `web`) for CI; local dev typically runs apps on host.

### Quickstart

```bash
bun run docker:infra:up
cd packages/database && bunx prisma migrate dev
bun run seed
bun dev
```

Port conflicts: increment host port in `compose/docker-compose.local.yml` and match `.env` — see [compose/README.md](../../compose/README.md).

| URL                   | Service                                   |
| --------------------- | ----------------------------------------- |
| http://localhost:5173 | Web PWA (Vite dev)                        |
| http://localhost:3000 | Express API                               |
| http://localhost:8025 | Mailpit UI                                |
| http://localhost:3001 | React Email preview (`bun run email:dev`) |

### Environment variables (`.env.example`)

```bash
DATABASE_URL="postgresql://conmon:conmon_dev_password@localhost:5434/conmon_db?schema=public"
MINIO_ENDPOINT="localhost"
MINIO_PORT=9000
MINIO_ACCESS_KEY="minioadmin"
MINIO_SECRET_KEY="minioadminpassword"
MINIO_BUCKET_NAME="conmon-inspections"
MINIO_REGION="us-east-1"
MINIO_USE_SSL=false
MINIO_FORCE_PATH_STYLE=true
SMTP_HOST="localhost"
SMTP_PORT=1025
EMAIL_FROM="ConMon <noreply@mydomain.com>"
SEED_ADMIN_EMAIL="admin@admin.com"
SEED_ADMIN_PASSWORD="password123"
```

---

## PowerSync sync rules (sketch)

Scope data by organization + user-permitted sites. Example bucket pattern:

```yaml
# powersync.yaml (sketch — implement in Phase 3)
bucket_definitions:
  site_data:
    parameters: SELECT site_id FROM user_site_assignments WHERE user_id = request.user_id()
    data:
      - SELECT id, site_id, name, description FROM sections WHERE site_id = bucket.site_id
      - SELECT id, section_id, cell_number, cell_type, description, image_url FROM flotation_cells WHERE section_id IN (SELECT id FROM sections WHERE site_id = bucket.site_id)
      - SELECT id, site_id, name, sort_order FROM component_templates WHERE site_id = bucket.site_id
      - SELECT id, cell_id, inspection_date, status, artisan_id FROM inspections WHERE cell_id IN (...) AND status IN ('DRAFT', 'SUBMITTED')
      - SELECT id, inspection_id, component_id, score, damage_notes FROM inspection_items WHERE inspection_id IN (...)
      # EXCLUDE: embedding columns, breakdown reports (server-only until needed offline)
```

Client uploads route: `POST /api/powersync/upload` — Express validates token, applies Prisma transaction.

---

## Background jobs (pg-boss)

| Job                        | Trigger                                                         | Action                                                                 |
| -------------------------- | --------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `send-manager-alert`       | Inspection/breakdown submitted matching site notification rules | Nodemailer email to configured managers                                |
| `process-inspection-image` | Photo uploaded                                                  | Compress, thumbnail, store final MinIO URL                             |
| `generate-embedding`       | New submitted inspection when `aiEnabled=true`                  | Mastra embed → update pgvector column                                  |
| `batch-vectorize-org`      | Admin/Manager AI activation (run now or scheduled)              | Chunk-process all NULL embeddings; set `vectorizationStatus=COMPLETED` |

Workers run in `apps/api` worker process or dedicated `ai-worker` container.

---

## Email notifications

**Configurable per site** (Admin sets rules). Recommended defaults:

| Rule                                | Default      |
| ----------------------------------- | ------------ |
| Critical inspection (any score ≤ 2) | On           |
| Breakdown/incident submitted        | On           |
| Every inspection submitted          | Off          |
| Daily digest                        | Off (future) |

Dev: all mail captured in Mailpit (http://localhost:8025).

Template fields align with [Email.csv](./reference-files/Email.csv) for breakdown/incident alerts.

---

## AI activation state machine

```
IDLE → (Admin/Manager triggers) → QUEUED → PROCESSING → COMPLETED
                                      ↓
                              aiEnabled = true
                              AI Analysis nav unlocked
                              Real-time embedding on new submissions
```

- **Run now:** immediate pg-boss batch job
- **Schedule:** pg-boss cron (e.g. 1:00 AM off-peak)
- **AI Analysis page:** Mastra agent with SQL aggregation tool + pgvector RAG tool
- Natural language queries filter by date range + section via SQL metadata, not re-embedding

---

## PWA offline strategy

1. **Service worker** caches JS/CSS/HTML/WASM (PowerSync binaries) via `vite-plugin-pwa`, with `/api/*` excluded from navigation fallback and static `/images/*` cached at runtime
2. **Install prompt** — Artisan app shell shows a dismissible install banner (Chrome `beforeinstallprompt`) or iOS Add to Home Screen guidance
3. **SW updates** — `registerSW` surfaces a reload toast when a new build is available
4. **PowerSync Web SDK** persists relational data in browser SQLite (`conmon-powersync-v2.db`), including hierarchy (sites, sections, cells, templates, assignments) and inspections
5. **Photos:** captured via `<input capture="environment">`; compressed to WebP (~250 KB) before local IndexedDB storage; flushed to MinIO on reconnect
6. **Sync badge** in header: Online & Synced | Syncing (N pending) | Offline Mode (N queued) — includes pending photo uploads
7. **Post-upload purge:** delete local photo blobs after MinIO confirms receipt

### Offline health checklist

**Infrastructure**

- [ ] `docker:infra:up` — Postgres, PowerSync `:8080`, MinIO running (optional LocalStack `:4566` when enabled)
- [ ] `VITE_POWERSYNC_URL` matches sync host
- [ ] `GET /api/powersync/token` returns token when authenticated

**PWA shell**

- [ ] Lighthouse: installable, maskable icon, SW registered
- [ ] Airplane mode: app shell loads, routes navigate
- [ ] Install banner works (Chrome); iOS hint shows (Safari)

**Hierarchy offline**

- [ ] Online: assignments + cell detail load
- [ ] Offline: same pages load from PowerSync SQLite
- [ ] Admin site change online → appears on artisan device after sync

**Inspection + photos**

- [ ] Offline: score + photo capture saves locally
- [ ] Reconnect: photos flush to MinIO, `storage_key` populated
- [ ] Submit succeeds after flush; `ps_crud` drains
- [ ] Manager sees submitted inspection via org-scoped `org_submitted_inspections` bucket

**Degradation**

- [ ] PowerSync init failure → app usable with HTTP fallbacks + clear message

---

## Reference data (seed source)

CSV files in [reference-files/](./reference-files/) — **spec sources, not runtime imports**:

| File                                                                                     | Use                                                   |
| ---------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| [Floatation Cells Heat Map.csv](./reference-files/Floatation%20Cells%20Heat%20Map.csv)   | Default cells, sections, 12 components, sample scores |
| [Components Condition Legend.csv](./reference-files/Components%20Condition%20Legend.csv) | Score definitions + UI colors                         |
| [ConMon Spec.csv](./reference-files/ConMon%20Spec.csv)                                   | Original role workflow (Reception → Artisan)          |
| [Email.csv](./reference-files/Email.csv)                                                 | Breakdown notification template                       |
| [Example of Analytics.csv](./reference-files/Example%20of%20Analytics.csv)               | Pivot table targets for analytics                     |

**Note:** CSV contains duplicate cell rows (e.g. `440FT30-4`, `440FT06-1`) — treat as data-quality examples; seed script should deduplicate.

---

## DDA compliance

- Business Zod schemas and rules live in `@repo/domain-*` (`./schemas`, `./services`); clients use `./api` hooks + `@repo/shared`
- Apps (`apps/web`, `apps/mobile`) are **presentation-only** — no `@repo/prisma`, `convex/react`, or direct DB clients
- Data access: `@repo/domain-*/api` + `@repo/shared/http` on the client; `apps/api` + `@repo/database` (Prisma) on the server
- Offline: PowerSync in `apps/web` + domain `./offline` — not template dual-transport headless
- Tier rules: [ARCHITECTURE.md](../../ARCHITECTURE.md) — Postgres + Express + PowerSync only (no Convex)

---

## Related

- [docs/codebase/README.md](../codebase/README.md) — curated folder and control-plane inventory (where to edit)
- [ARCHITECTURE.md](../../ARCHITECTURE.md) — monorepo tiers, domain packages, ESLint boundaries
- [project-tech-stack.md](./project-tech-stack.md) — stack table and diagram
- [project-user-flows.md](./project-user-flows.md) — role happy paths
- [project-scope.md](./project-scope.md) — MVP boundaries
- [project-implementation-plan.md](./project-implementation-plan.md) — phased checklist
- [CONTEXT.md](../../CONTEXT.md) — agent orientation
