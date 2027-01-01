# Domains — codebase inventory

**Audience:** Developers changing product contracts (Zod), business rules, client query hooks, or offline declarations.

**Covers:** All `packages/domains/*` workspaces (`@repo/domain-*`).

**Excludes:** Prisma schema ([`@repo/database`](../README.md)); HTTP route handlers ([apps/api/CODEBASE_INVENTORY.md](../../apps/api/CODEBASE_INVENTORY.md)); exhaustive listing of every schema file.

## Related docs

- [ARCHITECTURE.md](../../../../ARCHITECTURE.md) — domain tier and allowed imports
- [docs/domain-driven-architecture/README.md](../../../domain-driven-architecture/README.md)
- [packages/README.md](../README.md) — platform packages

## Table of contents

1. [Overview](#overview)
2. [Annotated tree](#annotated-tree)
3. [Folder guide (L0)](#folder-guide-l0)
4. [Key files (L1)](#key-files-l1)
5. [Offline ↔ PowerSync mapping](#offline--powersync-mapping)
6. [Core file guide](#core-file-guide)

## Overview

- Each domain is a **headless** package: `./schemas`, `./services`, `./api` (TanStack Query hooks), optional `./offline`.
- **No** `@repo/ui`, `@repo/ui-mobile`, or `@repo/database` in domains.
- Cross-domain imports are allowed domain→domain (see dependency notes in ARCHITECTURE).
- API routes in `apps/api` import `./schemas` and `./services`; clients import `./api`.

## Annotated tree

```text
packages/domains/
├── hierarchy/       # sites, sections, cells, templates
├── users/           # users, audit, system settings
├── assignments/     # shift assignments
├── inspections/     # inspections, breakdowns, evidence
└── ai-analysis/     # AI settings, RAG-related schemas/services
    └── src/
        ├── schemas/
        ├── services/
        ├── api/
        ├── offline/   # where applicable
        └── index.ts
```

## Folder guide (L0)

| Package | Domain focus | Standard `src/` layout | Start here |
| ------- | ------------ | ---------------------- | ---------- |
| `@repo/domain-hierarchy` | Sites, sections, cells, component templates | `schemas`, `services`, `api`, `offline` | `src/schemas/index.ts` |
| `@repo/domain-users` | Users, invitations profile, audit, system settings | same | `src/schemas/index.ts` |
| `@repo/domain-assignments` | Artisan/manager assignments | same | `src/schemas/index.ts` |
| `@repo/domain-inspections` | Inspection drafts, scores, breakdowns | same | `src/schemas/index.ts` |
| `@repo/domain-ai-analysis` | AI activation, knowledge, query payloads | same | `src/schemas/index.ts` |

## Key files (L1)

- **Each `package.json`** — `exports` map: `.`, `./schemas`, `./services`, `./api`, `./offline` (where present).
- **`src/schemas/index.ts`** — Request/response and form Zod; single source of truth for types (`z.infer`).
- **`src/services/`** — Pure business rules callable from `apps/api` (no Express types).
- **`src/api/`** — `useQuery` / `useMutation` hooks using `@repo/shared/http`.
- **`src/offline/`** — PowerSync-related declarations and helpers consumed by `apps/web`.

## Offline ↔ PowerSync mapping

Client SQLite tables are declared in [apps/web/src/lib/powersync/app-schema.ts](../../../../apps/web/src/lib/powersync/app-schema.ts). Domain `./offline` modules supply SDK-agnostic table metadata and SQL helpers used by [apps/web/src/lib/powersync/](../../../../apps/web/src/lib/powersync/).

| Domain package | `./offline` entry | Key modules | `app-schema.ts` tables |
| -------------- | ----------------- | ----------- | ------------------------ |
| `@repo/domain-hierarchy` | `src/offline/index.ts` | `declarative-schema.ts` (`hierarchyPowerSyncTables`), `hierarchy-sql.ts` | `sites`, `sections`, `flotation_cells`, `component_templates` |
| `@repo/domain-inspections` | `src/offline/index.ts` | `inspection-sql.ts` | `inspections`, `inspection_items`, `inspection_photos` |
| `@repo/domain-assignments` | `src/offline/index.ts` | Re-exports `./assignment-work-items` (**module pending** — barrel exists; implement file when assignment offline helpers land) | `user_site_assignments` |
| `@repo/domain-users` | `src/offline/index.ts` | Placeholder (comment only) | No dedicated replica tables in `app-schema` today |
| `@repo/domain-ai-analysis` | `src/offline/index.ts` | Placeholder (comment only) | Server-side AI; no client replica tables |

### Offline module notes (L2)

**`hierarchy/src/offline/declarative-schema.ts`**

- SDK-agnostic column lists (`hierarchyPowerSyncTables`); mapped to `@powersync/web` `Table` defs in web `app-schema.ts`.
- **Change guide** — New hierarchy column/table → update declarative schema, `app-schema.ts`, PowerSync sync rules, and server migrations together.

**`hierarchy/src/offline/hierarchy-sql.ts`** · **`inspections/src/offline/inspection-sql.ts`**

- SQL/query helpers for reading and mutating replicated rows; consumed by web repos (`hierarchy-repo.ts`, `inspection-repo.ts`, etc.).
- **Change guide** — Offline read/write behavior → domain SQL module first, then web PowerSync repos.

## Core file guide

**Core guide coverage: 8 entries** (5 domain roots + 3 platform bridges).

### `packages/domains/hierarchy/src/index.ts` (and `./schemas`)

- **Role** — Barrel for hierarchy domain; `./schemas` defines sites, sections, cells, templates DTOs and forms.
- **Entry points (L3)** — Exported schemas and types from `src/schemas/index.ts`; hooks from `./api`.
- **Control flow** — `apps/api` routes import schemas/services; web/mobile import `./api`.
- **Change guide** — Hierarchy or site switcher behavior → schemas first, then API route + hook + UI.
- **Boundaries** — May import `@repo/shared`, `@repo/domain-inspections` where modeled; no UI packages.

### `packages/domains/users/src/index.ts`

- **Role** — Users, roles, audit, notification/system settings contracts.
- **Entry points** — `./schemas`, `./api`, `./services`, `./offline` exports per `package.json`.
- **Change guide** — Admin user CRUD or settings → `domain-users` schemas/services; RBAC enforcement stays in API middleware.

### `packages/domains/assignments/src/index.ts`

- **Role** — Assignment create/list/unassign contracts and hooks.
- **Change guide** — Manager/artisan assignment flows → schemas + `apps/api/src/routes/assignments.ts` + web pages.

### `packages/domains/inspections/src/index.ts`

- **Role** — Inspection lifecycle, scores, breakdown reports, evidence metadata.
- **Change guide** — Field inspection or history → schemas; offline upload rules also touch `apps/web/src/lib/powersync/`.

### `packages/domains/ai-analysis/src/index.ts`

- **Role** — AI settings, knowledge ingestion shapes, manager analysis payloads.
- **Change guide** — AI activation or RAG → schemas + `apps/api` AI routes/Mastra tools.

### Shared control plane — `packages/shared/src/http.ts`

- **Role** — `apiRequest`, `HeadlessApiError`; cookie-based fetch to Express API.
- **Entry points (L3)** — `apiRequest<ResponseBody>(...)`.
- **Control flow** — Used by all domain `./api` hooks; configured via `setHeadlessConfig` in app entrypoints.
- **Boundaries** — `@repo/shared` only imports `@repo/shared`.

### Shared control plane — `packages/auth/src/create-auth.ts`

- **Role** — Better Auth instance (email/password, organization, admin plugins).
- **Entry points (L3)** — `createAuth()`, `getAuth()` from `@repo/auth`.
- **Control flow** — Mounted at `/api/auth/*` in `apps/api/src/app.ts`; uses `@repo/database` Prisma adapter.
- **Boundaries** — Auth package is platform tier; not imported from `apps/web` server code.

### Shared control plane — `packages/database/src/index.ts`

- **Role** — Prisma client export and db utilities for **server** workspaces.
- **Change guide** — Schema changes → `packages/database/prisma/schema.prisma` + migrations; never import from client apps.

### Shared control plane — `@repo/rag-engine`

- **Role** — Server-side retrieval and embedding ports (not a domain package).
- **Pointer** — Exports, callers, and import boundaries: [packages/README.md — rag-engine](../README.md#rag-engine).

_last verified: 2026-12-22_