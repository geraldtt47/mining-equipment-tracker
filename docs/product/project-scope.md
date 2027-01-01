# ConMon — scope & requirements

**Delivery roadmap:** [project-implementation-plan.md](./project-implementation-plan.md)  
**Architecture:** [system-architecture.md](./system-architecture.md)  
**Last updated:** 2026-08-18

Detailed task status, API contracts, and phase exit criteria live in [project-implementation-plan.md](./project-implementation-plan.md).

## Status legend

| Label | Meaning |
|-------|---------|
| **Shipped** | Production-ready path wired end-to-end |
| **Partial** | Some routes/APIs or UI only |
| **Planned** | In scope, not built |
| **Out of MVP** | Explicitly deferred |

## MVP snapshot by area

| Area | Status | Notes |
|------|--------|-------|
| Auth (email/password + org invites) | Shipped | Better Auth, login/reset/invite pages, API RBAC, app shell |
| Site / Section / Cell / Component admin | Shipped | Site switcher, section tabs, cell cards |
| Artisan assignments (site / section / cell) | Shipped | Granular scope per user |
| Inspection capture (PWA offline) | Shipped | PowerSync + auto-save drafts + submit |
| Breakdown / incident workflow | Planned | Separate from routine inspection |
| Manager analytics + heat map | Planned | Latest inspection, worst score color |
| Inspections datatable + legend colors | Planned | Matches CSV heat-map layout |
| CSV / PDF export | Planned | From inspections table |
| Configurable email notifications | In | Per-site `SiteNotificationSetting` + pg-boss `send-manager-alert` |
| Dokploy CI/CD (main → prod, development → dev) | Partial | GitHub Actions workflows shipped; Dokploy deploy ops unverified — see [deployment.md](./deployment.md) |
| Mobile native app | Out of MVP | Phase 7+ |
| Multi-customer SaaS | Out of MVP | Single-tenant org for v1 |
| Desktop (Tauri) | Out of MVP | Web PWA covers tablet use |
| Convex backend | Out of MVP | Postgres + Express only |

## MVP snapshot by surface

| Area | Web PWA | Mobile | Status |
|------|---------|--------|--------|
| Auth (sign in / session) | Shipped | Out of MVP | Login, reset/invite, `ProtectedRoute`, `RoleGuard`, sidebar-07 |
| Site hierarchy CRUD | Shipped | — | Admin / permitted Manager |
| Inspection capture | Shipped | — | Offline-first sheet UI |
| Manager dashboard + heat map | Planned | — | Section tabs, cell grid |
| Analytics pivots | Planned | — | Section × condition counts |
| AI Analysis | Planned | — | Gated by `aiEnabled` |
| Breakdown reports | Shipped | — | Linked to cell/component |
| Offline sync | Shipped | — | PowerSync + status badge |

## In scope (MVP v1)

- Single-tenant Better Auth Organization with **email/password** sign-in
- **Organization invitations** via React Email (`noreply@mydomain.com`)
- Mining **site switcher** (sidebar-07); Admin / permitted Manager creates sites
- **Section tabs** with modals (name + description tooltip)
- **Flotation cell cards** with search, filters, add/edit modals, drill-down to inspections
- **Inspection sheet** (full-width): component toggle groups, legend colors, photo on score ≤ 2
- Auto-save drafts to PowerSync; Submit validates and syncs to Postgres
- **Separate breakdown/incident** workflow with email template fields
- Manager **heat map** (latest submitted inspection, worst component score)
- Inspections **datatable** with component columns color-coded per legend
- **CSV and PDF export**
- **Configurable email** notifications per site (Nodemailer → Mailpit dev)
- **AI-ready schema** (pgvector); Admin/Manager **AI activation** toggle + batch backfill
- Docker Compose dev stack: Postgres, PowerSync, MinIO, Mailpit
- Seed data from [reference-files/](./reference-files/) (14 components, sample cells)

## Out of scope (MVP)

- Multi-customer SaaS (multiple isolated tenants)
- Native mobile app (Expo deferred to Phase 7)
- Desktop Tauri shell
- Convex backend
- Real-time collaborative editing
- Billing / payments
- Daily email digest (future enhancement)

## Non-goals

- Replacing the customer's ERP or CMMS — ConMon captures inspection data and reports
- Running embedding/LLM calls without explicit Admin/Manager AI activation
- Syncing pgvector embedding columns to client devices

## Condition score requirements

| Score | Label | Photo required |
|-------|-------|----------------|
| 1 | Severely damaged | Yes |
| 2 | Component defected: long term replacement required | Yes |
| 3 | Condition to be monitored | No |
| 4 | Condition adequate | No |
| 5 / 6 | Not inspected / not applicable | No |

UI renders 5 buttons; storage uses scores 1–6 per [Components Condition Legend.csv](./reference-files/Components%20Condition%20Legend.csv).

## Default component catalog (seed)

Site-level template — **12** components from [Floatation Cells Heat Map.csv](./reference-files/Floatation%20Cells%20Heat%20Map.csv) named columns (docs previously said 14):

Disperser, Hood, Rotor, Draft tube, False bottom, Air pipe, Bearing, V-belts, Motor Pulley, Mechanism frame, Stand pipe, Stator

Admin/Manager can add, remove, or reorder per site.

## Cell types

- Standard Cell (default)
- Mechanical Cell
- Pneumatic Cell

## Reference files

CSV files in [reference-files/](./reference-files/) are **specification sources** for seed scripts and analytics targets — not runtime imports. See [system-architecture.md § Reference data](./system-architecture.md#reference-data-seed-source).

## Related

- [project-summary.md](./project-summary.md)
- [project-user-flows.md](./project-user-flows.md)
- [plans/README.md](../../plans/README.md)
