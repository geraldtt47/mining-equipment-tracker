# Web PWA (`apps/web`) — codebase inventory

**Audience:** Frontend developers changing routes, role shells, offline sync, or page-level MVP UI.

**Covers:** Vite + React Router product app (`web` package).

**Excludes:** Full web route matrix ([project-implementation-plan.md](../../../product/project-implementation-plan.md)); per-screen product mapping ([screen-inventory.md](../../../product/design/screen-inventory.md) — linked below).

## Related docs

- [screen-inventory.md](../../../product/design/screen-inventory.md) — design/prototype status per screen
- [project-user-flows.md](../../../product/project-user-flows.md) — role journeys
- [packages/domains/CODEBASE_INVENTORY.md](../../packages/domains/CODEBASE_INVENTORY.md)

## Table of contents

1. [Overview](#overview)
2. [Data flow](#data-flow)
3. [Annotated tree](#annotated-tree)
4. [Folder guide (L0)](#folder-guide-l0)
5. [Key files (L1)](#key-files-l1)
6. [Core file guide](#core-file-guide)

## Overview

- Primary MVP UI: **tablet-first** PWA with Vite (`:5173`) and Express API proxy in dev.
- Routing and role guards in `App.tsx`; most pages under `src/pages/{admin,manager,artisan,sites,operations}/`.
- Server state via `@repo/domain-*/api` hooks; HTTP via `@repo/shared/http` configured in `main.tsx`.
- **PowerSync** offline layer under `src/lib/powersync/` inside authenticated shell.
- Presentation imports `@repo/ui` only (not `@repo/database`).

## Data flow

```mermaid
sequenceDiagram
  participant Page as pages_components
  participant Hook as domain_api_hooks
  participant HTTP as shared_http
  participant API as apps_api
  participant PS as powersync_sqlite

  Page->>Hook: useQuery_useMutation
  Hook->>HTTP: apiRequest
  HTTP->>API: REST_cookies
  Page->>PS: offline_reads_uploads
  PS->>API: sync_token_crud
```

## Annotated tree

```text
apps/web/
├── src/
│   ├── main.tsx              # Bootstrap
│   ├── App.tsx               # Route tree
│   ├── pages/                # Route targets by role
│   ├── components/           # Shared UI, inspection, sync
│   ├── layouts/              # App shell, sidebars
│   ├── lib/
│   │   ├── powersync/        # Offline control plane
│   │   ├── pwa/              # Service worker
│   │   └── auth-client.ts    # Better Auth client
│   └── hooks/
├── vite.config.ts
└── index.html
```

## Folder guide (L0)

| Path | Purpose | Start here |
| ---- | ------- | ---------- |
| `src/main.tsx` | React root, providers, API base URL | `setHeadlessConfig` |
| `src/App.tsx` | All routes and `RoleGuard` wiring | Route list |
| `src/pages/admin/` | Admin configuration screens | Per-page `*-page.tsx` |
| `src/pages/manager/` | Manager dashboard, reports, AI | `dashboard-page.tsx` |
| `src/pages/artisan/` | Assignments, history, sync queue | `assignments-page.tsx` |
| `src/pages/sites/` | Site/cell inspection UX | `inspection-scores-page.tsx` |
| `src/lib/powersync/` | SQLite sync, upload, schema | `powersync-provider.tsx` |
| `src/components/inspection/` | Score grid, sheet, photos | Feature-heavy presentation |
| `src/components/sync/` | Sync status UI | `sync-page-content.tsx` |

## Key files (L1)

- **`src/main.tsx`** — `QueryProvider`, `ThemeProvider`, `setHeadlessConfig`, PWA service worker registration, `AppToaster`.
- **`src/App.tsx`** — `BrowserRouter`, public auth routes, protected `AppShell` + `PowerSyncAppProvider`.
- **`vite.config.ts`** — Dev server, proxy to API, PWA plugin.
- **`src/lib/auth-client.ts`** — Better Auth React client for session.
- **`src/lib/query-provider.tsx`** — Re-exports/wraps `@repo/shared/query`.

## Core file guide

**Core guide coverage: 10 files**

### `src/main.tsx`

- **Role** — Client bootstrap: global CSS, providers, headless API base URL, PWA.
- **Entry points (L3)** — `setHeadlessConfig(createHeadlessConfig(...))`, `registerConmonServiceWorker()`.
- **Change guide** — API base URL behavior → here; new global provider → wrap inside `QueryProvider`.

### `src/App.tsx`

- **Role** — Authoritative React Router map and nested role layouts.
- **Entry points (L3)** — `App()`; `Routes` / `Route` declarations.
- **Change guide** — New authenticated path → add `Route` with `RoleGuard`; public auth pages outside `ProtectedRoute`.
- **Boundaries** — Presentation only; fetch via domain hooks.

### `src/components/protected-route.tsx`

- **Role** — Redirects unauthenticated users to `/login` with return URL.
- **Entry points (L3)** — `ProtectedRoute`; uses `authClient.useSession()`.

### `src/components/role-guard.tsx`

- **Role** — Enforces `appRole` for admin/manager/artisan sections.
- **Change guide** — New role-only section → wrap route element; role enum from shared/domain schemas.

### `src/components/role-home-redirect.tsx`

- **Role** — `/` → role-appropriate home path.
- **Change guide** — Default landing per role → edit redirect targets here.

### `src/lib/query-provider.tsx`

- **Role** — TanStack Query client for entire web app.
- **Change guide** — Global query defaults → shared provider in `@repo/shared/query` if cross-app.

### `src/lib/powersync/powersync-provider.tsx`

- **Role** — Opens PowerSync DB, wires connector, background CRUD drain, session change resets.
- **Entry points (L3)** — `PowerSyncAppProvider`; uses `ConmonBackendConnector`, `appSchema`.
- **Control flow** — Wraps authenticated routes in `App.tsx`; children use PowerSync context hooks.
- **Change guide** — Sync lifecycle bugs → start here; schema changes → `app-schema.ts` + [domain offline mapping](../../packages/domains/CODEBASE_INVENTORY.md#offline--powersync-mapping).

### `src/lib/powersync/connector.ts`

- **Role** — `PowerSyncBackendConnector`: fetch JWT, upload CRUD batches to API.
- **Entry points (L3)** — `ConmonBackendConnector.fetchCredentials`, `uploadData`.
- **Change guide** — Upload ordering/ownership → related helpers in same folder (`crud-upload-order`, `inspection-crud-ownership`); domain SQL → [packages/domains offline mapping](../../packages/domains/CODEBASE_INVENTORY.md#offline--powersync-mapping).

### `src/lib/powersync/app-schema.ts`

- **Role** — Client SQLite schema mirroring replicated tables.
- **Change guide** — New replicated table → schema here + server PowerSync rules + domain `./offline` ([mapping table](../../packages/domains/CODEBASE_INVENTORY.md#offline--powersync-mapping)).

### `src/lib/powersync/powersync-singleton.ts`

- **Role** — Shared `PowerSyncDatabase` instance and local reset helpers.
- **Change guide** — “Clear offline data” flows → `resetPowerSyncLocalData` consumers.

_last verified: 2026-12-22_