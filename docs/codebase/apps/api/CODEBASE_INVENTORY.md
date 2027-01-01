# API (`apps/api`) — codebase inventory

**Audience:** Backend developers changing REST routes, auth, background jobs, uploads, PowerSync tokens, or Mastra/RAG.

**Covers:** Express API workspace (`api` package).

**Excludes:** Full API contract tables ([project-implementation-plan.md](../../../product/project-implementation-plan.md)); Prisma schema field lists (`packages/database`).

## Related docs

- [system-architecture.md](../../../product/system-architecture.md) — stack and integrations
- [ARCHITECTURE.md](../../../../ARCHITECTURE.md) — only this app uses Prisma/pg-boss server-side
- [packages/domains/CODEBASE_INVENTORY.md](../../packages/domains/CODEBASE_INVENTORY.md)

## Table of contents

1. [Overview](#overview)
2. [Request flow](#request-flow)
3. [Annotated tree](#annotated-tree)
4. [Folder guide (L0)](#folder-guide-l0)
5. [Key files (L1)](#key-files-l1)
6. [Core file guide](#core-file-guide)
7. [Background jobs (pg-boss)](#background-jobs-pg-boss)
8. [Job pipeline](#job-pipeline)
9. [Mastra / AI orchestration](#mastra--ai-orchestration)

## Overview

- Express server on port **3000** (default); serves `/api/*` JSON and mounts Better Auth at `/api/auth/*`.
- Validates with Zod from `@repo/domain-*/schemas`; business rules in `@repo/domain-*/services`.
- **pg-boss** workers for emails, image processing, embeddings, batch vectorization.
- **MinIO** presigned URLs for media; **PowerSync** JWT endpoint for offline sync.
- **Mastra** agents/tools under `src/mastra/` for AI/RAG paths.
- Production may static-serve `apps/web/dist` from the same process.

## Request flow

```mermaid
sequenceDiagram
  participant Client as Client_or_PowerSync
  participant App as app.ts_router
  participant Auth as auth_middleware
  participant Route as routes_*.ts
  participant Dom as domain_services
  participant DB as Prisma

  Client->>App: HTTP /api/...
  App->>Auth: requireSession_optional_RBAC
  Auth->>Route: handler
  Route->>Dom: parse_Zod_execute_rules
  Dom->>DB: prisma_queries
  DB-->>Route: rows
  Route-->>Client: JSON_DTO
```

## Annotated tree

```text
apps/api/
├── src/
│   ├── index.ts           # Process entry, pg-boss start
│   ├── app.ts             # createApp(), router mount
│   ├── routes/            # Express routers per resource
│   ├── lib/               # Auth, db, jobs, minio, helpers
│   ├── workers/           # pg-boss job handlers
│   └── mastra/            # Agents and tools
├── scripts/               # Seeds, e2e helpers
└── test/                  # bun:test API tests
```

## Folder guide (L0)

| Path | Purpose | Start here |
| ---- | ------- | ---------- |
| `src/index.ts` | Bootstrap + shutdown | Listen, env load |
| `src/app.ts` | Express app factory | `createApp()` |
| `src/routes/` | REST routers | One file per resource area |
| `src/lib/` | Shared API infrastructure | `auth-middleware.ts`, `db.ts`, `jobs.ts` |
| `src/workers/` | pg-boss consumers | Named by job in `job-names.ts` |
| `src/mastra/` | AI orchestration | `index.ts`, `agents/`, `tools/` |
| `scripts/` | Seed and e2e data scripts | `seed.ts`, `seed-mining-demo.ts` |
| `test/` | Integration-style route tests | `*-routes.test.ts` |

## Key files (L1)

- **`src/index.ts`** — Loads `.env`, validates production env, starts HTTP server and pg-boss, SIGTERM shutdown.
- **`src/app.ts`** — CORS, health, Better Auth raw handler, JSON body, mounts all routers, optional static web dist.
- **`src/lib/auth-middleware.ts`** — Session resolution and `requireAppRole` for ADMIN/MANAGER/ARTISAN.
- **`src/lib/db.ts`** — Prisma client for API process.
- **`src/lib/pg-boss.ts`** / **`src/lib/jobs.ts`** / **`src/lib/job-names.ts`** — Queue start and enqueue helpers.
- **`package.json`** — `dev`, `test`, seed script aliases via root `bun run seed*`.

## Core file guide

**Core guide coverage: 19 files** (11 HTTP/infrastructure + 4 pg-boss workers + 4 Mastra)

### `src/app.ts`

- **Role** — Single Express composition root: middleware, auth mount, API routers, prod static SPA fallback.
- **Entry points (L3)** — `createApp()`; mounts `toNodeHandler(auth)` on `/api/auth/*path`.
- **Control flow** — Imports routers from `./routes/*`; calls `getAuth()` from `@repo/auth`.
- **Change guide** — New top-level API prefix → add router import and `app.use(...)` here; keep Better Auth before `express.json()`.
- **Boundaries** — App tier; may import domains, auth, database—not `@repo/ui`.

### `src/index.ts`

- **Role** — Process entry: env, listen, start/stop pg-boss and storage quota refresh.
- **Entry points (L3)** — Side-effect bootstrap; `shutdown()` on SIGTERM.
- **Change guide** — Global startup hooks (new background service) → start here after `createApp()`.

### `src/lib/auth-middleware.ts`

- **Role** — Cookie session → request user; RBAC middleware arrays for routes.
- **Entry points (L3)** — `requireSession`, `requireAppRole(...)`, `getRequestAuthUser`.
- **Change guide** — New role gate → extend middleware; keep plugin config in `@repo/auth`.

### `src/lib/db.ts`

- **Role** — API-scoped Prisma access.
- **Change guide** — Do not duplicate client in routes; import shared db helper.

### `src/lib/job-names.ts`

- **Role** — Canonical pg-boss queue name constants.
- **Entry points (L3)** — `SEND_MANAGER_ALERT_JOB`, `PROCESS_INSPECTION_IMAGE_JOB`, `GENERATE_EMBEDDING_JOB`, `BATCH_VECTORIZE_ORG_JOB`.

### `src/lib/pg-boss.ts`

- **Role** — Start/stop boss, register workers, `sendJob`.
- **Control flow** — `index.ts` calls `startPgBoss()`; workers imported dynamically.
- **Change guide** — New background job → add name, worker file, registration in `startPgBoss`, enqueue helper in `jobs.ts`.

### `src/lib/jobs.ts`

- **Role** — Typed enqueue functions used by routes after mutations.
- **Entry points (L3)** — `enqueueSendManagerAlert`, `enqueueProcessInspectionImage`, `enqueueGenerateEmbedding`, `enqueueBatchVectorizeOrg`.

### `src/routes/powersync.ts`

- **Role** — Issues PowerSync credentials for authenticated users.
- **Change guide** — Sync auth or endpoint changes → this router + web `connector.ts` + deployment PowerSync config.

### `src/routes/media.ts`

- **Role** — Presigned upload/view URLs (MinIO); storage quota integration.
- **Change guide** — Photo pipeline → media routes + `lib/minio*.ts` + web photo sync.

### `src/routes/ai.ts`

- **Role** — HTTP surface for manager AI features and settings activation.
- **Change guide** — New AI endpoint → route + Mastra agent/tool + domain schemas.

### `src/routes/inspections.ts` (representative domain router)

- **Role** — Pattern for site-scoped inspection REST: Zod parse → domain services → JSON.
- **Control flow** — Typical imports from `@repo/domain-inspections/schemas` and `./services`.
- **Change guide** — Copy this pattern for new resources; do not embed business rules inline.

## Background jobs (pg-boss)

| Worker file | Job name | Enqueued via | Typical trigger |
| ----------- | -------- | ------------ | ---------------- |
| `workers/send-manager-alert.ts` | `SEND_MANAGER_ALERT_JOB` | `enqueueSendManagerAlert` | `breakdown-reports.ts`; `lib/inspection-upload.ts` on submit |
| `workers/process-inspection-image.ts` | `PROCESS_INSPECTION_IMAGE_JOB` | `enqueueProcessInspectionImage` | `lib/inspection-upload.ts` on photo create |
| `workers/generate-embedding.ts` | `GENERATE_EMBEDDING_JOB` | `enqueueGenerateEmbedding` | `lib/inspection-upload.ts` on submit |
| `workers/batch-vectorize-org.ts` | `BATCH_VECTORIZE_ORG_JOB` | `enqueueBatchVectorizeOrg` | `routes/ai.ts` on knowledge vectorization |

**Helper (not a queue):** `workers/generate-knowledge-embedding.ts` — `generateKnowledgeChunkEmbedding` used inside `batch-vectorize-org.ts`; only four names in `job-names.ts`.

Workers register in `lib/pg-boss.ts` → `connectAndRegisterWorkers`.

### `src/workers/send-manager-alert.ts`

- **Role** — Email managers on breakdown or submitted inspection (React Email + Nodemailer via `@repo/auth` mailer).
- **Entry points (L3)** — `sendManagerAlert({ inspectionId?, breakdownReportId? })`.
- **Called by** — pg-boss consumer for `SEND_MANAGER_ALERT_JOB`.
- **Change guide** — Alert content or recipients → worker + `@repo/email` templates + `@repo/domain-users/services` notification rules.
- **Boundaries** — Server-only; Prisma + email; no UI imports.

### `src/workers/process-inspection-image.ts`

- **Role** — Post-upload image processing (thumbnails / storage pipeline for inspection photos).
- **Entry points (L3)** — `processInspectionImage({ photoId })`.
- **Called by** — pg-boss `PROCESS_INSPECTION_IMAGE_JOB`.
- **Change guide** — Photo processing → worker + MinIO libs + inspection upload path in `lib/inspection-upload.ts`.

### `src/workers/generate-embedding.ts`

- **Role** — Build/store vector embedding for a submitted inspection (RAG source data).
- **Entry points (L3)** — `generateEmbedding({ inspectionId })`.
- **Called by** — pg-boss `GENERATE_EMBEDDING_JOB`.
- **Change guide** — Embedding text or model → worker + `lib/embedding.ts`; revectorize demo via `bun run seed:mining-demo:revectorize`.

### `src/workers/batch-vectorize-org.ts`

- **Role** — Batch-embed organization knowledge chunks for vector search.
- **Entry points (L3)** — `batchVectorizeOrg({ organizationId })`.
- **Called by** — pg-boss `BATCH_VECTORIZE_ORG_JOB`; uses `generate-knowledge-embedding.ts` per chunk.
- **Change guide** — Knowledge ingestion scale or scheduling → worker + `routes/ai.ts` enqueue options (`startAfter`).

## Job pipeline

```mermaid
sequenceDiagram
  participant Route as routes_or_inspection_upload
  participant Jobs as lib_jobs.ts
  participant Boss as pg_boss
  participant Worker as src_workers
  participant Side as DB_email_MinIO

  Route->>Jobs: enqueue*
  Jobs->>Boss: sendJob
  Boss->>Worker: job_handler
  Worker->>Side: persist_notify
```

## Mastra / AI orchestration

Related eval tooling (not production HTTP): [eval/rag/](../../../../eval/rag/README.md) · [docs/testing/rag-evaluation.md](../../../testing/rag-evaluation.md).

| File | Role |
| ---- | ---- |
| `mastra/index.ts` | Re-exports `runAnalysisQuery` |
| `mastra/agents/analysis-agent.ts` | Mastra `Agent`; tools + `AiQueryResponseDto` |
| `mastra/tools/vector-rag.ts` | Semantic retrieval via `@repo/rag-engine/retrieval` |
| `mastra/tools/sql-aggregates.ts` | Prisma SQL metrics for manager questions |

HTTP entry: `routes/ai.ts` calls `runAnalysisQuery` from `mastra/index.ts`.

### `src/mastra/index.ts`

- **Role** — Public Mastra surface for the API package.
- **Entry points (L3)** — `runAnalysisQuery` (from `./agents/analysis-agent`).
- **Change guide** — Add new exported orchestration entry points here sparingly; keep agents/tools in subfolders.

### `src/mastra/agents/analysis-agent.ts`

- **Role** — Composes Mastra agent with `sqlAggregates` and `vectorRag` tools; returns `@repo/domain-ai-analysis/schemas` DTO.
- **Entry points (L3)** — `runAnalysisQuery({ organizationId, query, dateFrom?, dateTo?, ... })`.
- **Control flow** — `routes/ai.ts` → `runAnalysisQuery` → tools → OpenAI via Mastra model id.
- **Change guide** — Prompt, tool choice, or response shape → agent + domain schemas; requires `OPENAI_API_KEY`.

### `src/mastra/tools/vector-rag.ts`

- **Role** — Mastra tool wrapping `queryAnalysisContexts` from `@repo/rag-engine/retrieval`.
- **Entry points (L3)** — `createVectorRagTool(context)`; tool id `vector_rag`.
- **Change guide** — Retrieval limits or context formatting → tool + `packages/rag-engine`; run `bun run rag:eval` after embedding changes.

### `src/mastra/tools/sql-aggregates.ts`

- **Role** — Mastra tool for structured metrics (section counts, rosters, last inspections, etc.) via Prisma.
- **Entry points (L3)** — `createSqlAggregatesTool(context)`; `metric` enum in input schema.
- **Change guide** — New manager metric → extend `metric` enum + query branch; keep SQL parameterized via Prisma builder.

_last verified: 2026-12-22_