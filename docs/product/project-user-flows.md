# ConMon — user flows (happy paths)

Document **primary success paths** per role and surface. Aligned with [project-scope.md](./project-scope.md) and [system-architecture.md](./system-architecture.md).

---

## Web PWA — Sign in (email/password)

```mermaid
sequenceDiagram
  participant User
  participant Web as apps/web
  participant Auth as Better Auth
  participant API as apps/api

  User->>Web: Open /login
  User->>Web: Submit email + password
  Web->>Auth: POST /api/auth/sign-in/email
  Auth->>API: Session cookie
  API-->>Web: Authenticated
  Web-->>User: Redirect dashboard
```

## Web PWA — Invite accept

```mermaid
sequenceDiagram
  participant Admin
  participant API as apps/api
  participant Email as Nodemailer
  participant Invitee
  participant Web as apps/web

  Admin->>API: invite-member (role MANAGER/ARTISAN)
  API->>Email: React Email invitation template
  Invitee->>Web: Click accept link
  Web->>API: Accept invitation + set password
  API-->>Web: Member added to org
```

---

## Web PWA — Artisan: capture inspection

**Status:** Shipped

```mermaid
sequenceDiagram
  participant Artisan
  participant PWA as apps/web PWA
  participant PS as PowerSync SQLite
  participant API as apps/api Express
  participant PG as PostgreSQL

  Artisan->>PWA: Sign in
  PWA->>API: Better Auth session
  Artisan->>PWA: Open assigned cell
  Artisan->>PWA: + New Inspection (full-width Sheet)
  loop Auto-save
    Artisan->>PWA: Score component / add photo
    PWA->>PS: Write DRAFT locally
  end
  Artisan->>PWA: Save Draft (confirm)
  PWA-->>Artisan: Draft saved toast
  Artisan->>PWA: Submit
  PWA->>PWA: Validate scores + photos if score lte 2
  PWA->>PS: Set status SUBMITTED
  PS->>API: Upload mutations when online
  API->>PG: Prisma transaction
  API-->>PWA: Sync complete badge
```

### Steps

1. Artisan signs in → sees **Shift Assignments** (cells scoped to site/section/cell assignment)
2. Opens cell → **inspections table** → **+ New Inspection**
3. Full-width **Sheet**: score each component via toggle group; score ≤ 2 expands photo + notes
4. Changes **auto-save** as DRAFT to PowerSync SQLite
5. **Save Draft** confirms auto-save; **Submit** validates and marks SUBMITTED
6. When online: sync to Postgres; pg-boss may enqueue email (per site rules) and embedding (if AI enabled)

---

## Web PWA — Manager: review heat map and export

**Status:** Shipped

```mermaid
flowchart TD
  Login[Sign in as Manager] --> Dashboard[Site Dashboard]
  Dashboard --> HeatMap[Section heat map]
  HeatMap --> SectionTab[Select Section tab]
  SectionTab --> CellGrid[Cell cards grid]
  CellGrid --> CellDetail[View/Inspect cell]
  CellDetail --> Table[Inspections datatable]
  Table --> Export[Export CSV or PDF]
  Table --> Filter[Search and filter by date]
```

### Steps

1. Manager selects **mining site** from sidebar switcher
2. **Site Dashboard** shows KPI cards + section heat map (cell color = worst score from latest SUBMITTED inspection)
3. Drills into **Section tab** → cell cards with Last Inspection Date
4. **View/Inspect** → inspections table with legend-colored component columns
5. **Export CSV/PDF** for reporting
6. Optional: **Damage Review Queue** for photos on critical scores

---

## Web PWA — Admin: configure site hierarchy

```mermaid
sequenceDiagram
  participant Admin
  participant PWA as apps/web
  participant API as apps/api

  Admin->>PWA: Sign in
  Admin->>PWA: Site Switcher → + Add Mining Site
  Admin->>PWA: Add Section modal
  Admin->>PWA: Section tab → + Flotation Cell modal
  Admin->>PWA: Assign artisans to site/section/cell
  Admin->>PWA: Users and Access → invite Manager/Artisan
  Admin->>PWA: Notification settings per site
  Admin->>PWA: AI Settings → activate or schedule vectorization
  PWA->>API: CRUD via REST
```

### Steps

1. Admin creates **mining site** from sidebar switcher
2. Adds **sections** (name + description for tooltip) — appear as tabs
3. Adds **flotation cells** per section (name, type, description, image, assigned artisans)
4. Manages **component template** for site (default 14 from seed; add/remove/reorder)
5. Invites users; assigns **Manager** permissions (e.g. can create sites)
6. Configures **email notification rules** per site
7. Optionally **activates AI** (run now or schedule off-peak batch)

---

## Web PWA — Breakdown / incident report

Separate workflow from routine inspection. Linked to cell, component, and optionally originating inspection.

```mermaid
flowchart LR
  Start[Artisan or Manager] --> Form[Breakdown form]
  Form --> Photos[Before/after photos]
  Form --> Details[Type, times, fitter, spares]
  Details --> Submit[Submit report]
  Submit --> Email[pg-boss send-manager-alert]
  Submit --> Sync[Sync to Postgres]
```

Fields align with [Email.csv](./reference-files/Email.csv) template.

---

## Web PWA — AI Analysis (when enabled)

Gated by `OrganizationAiSetting.aiEnabled = true`.

```mermaid
sequenceDiagram
  participant Manager
  participant PWA as apps/web
  participant API as apps/api
  participant Mastra as Mastra agent
  participant PG as PostgreSQL pgvector

  Manager->>PWA: Open AI Analysis
  Manager->>PWA: Natural language query + date range
  PWA->>API: POST /api/ai/query
  API->>Mastra: Agent with SQL + vector tools
  Mastra->>PG: Aggregate counts + similarity search
  Mastra-->>API: Summary + chart data
  API-->>PWA: Render insights + optional charts
```

---

## UI navigation map

```mermaid
flowchart TD
  Switcher[Site Switcher] --> SectionTabs[Section Tabs]
  SectionTabs --> CellGrid[Cell Cards]
  CellGrid --> CellDetail[Inspections Table]
  CellDetail --> NewSheet[New Inspection Sheet]
  CellGrid --> AddSection[+ Add Section modal]
  CellGrid --> AddCell[+ Add Cell modal]
```

**Back buttons** required on all drill-down pages (cell detail → cell grid → dashboard).

---

## Offline and sync status

Header badge states (see [system-architecture.md](./system-architecture.md)):

| State                   | Meaning                           |
| ----------------------- | --------------------------------- |
| Online and Synced       | All local mutations uploaded      |
| Syncing (N pending)     | Upload in progress                |
| Offline Mode (N queued) | Working locally; safe to continue |

---

## Mobile (Phase 7+ — planned)

Expo app will mirror Artisan flows using `@repo/domain-*` + `@repo/shared` headless hooks and `@repo/ui-mobile`. PowerSync React Native SDK replaces Web SDK.

```mermaid
flowchart TB
  Expo[apps/mobile Expo] --> Core["@repo/domain-*/api (React Query) and @repo/shared/http"]
  Core --> PSNative[PowerSync RN SDK]
  Core --> API[apps/api Express]
```

---

## Related

- [project-scope.md](./project-scope.md)
- [system-architecture.md](./system-architecture.md)
- [stitch/mobile/DESIGN.md](../../stitch/mobile/DESIGN.md) — mobile IA (future)
- [docs/manual/10-cross-platform-design.md](../../docs/manual/10-cross-platform-design.md)
