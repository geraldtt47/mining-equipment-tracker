# Architecture — ai-analysis

## Boundaries

| Layer              | Location                          | Responsibility                              |
| ------------------ | --------------------------------- | ------------------------------------------- |
| Zod + pure helpers | `@repo/domain-*` + `@repo/shared` | DTOs, embedding text builder, nav gating    |
| HTTP routes        | `apps/api/src/routes/ai.ts`       | RBAC, validate, enqueue jobs                |
| Workers            | `apps/api/src/workers/`           | `generate-embedding`, `batch-vectorize-org` |
| Mastra             | `apps/api/src/mastra/`            | Analysis agent, SQL + vector tools          |
| UI                 | `apps/web`                        | `/admin/ai` settings, `/manager/ai` chat    |

Apps remain presentation-only — no Prisma or Mastra in `apps/web`.

## State machine

```
IDLE → QUEUED (activate) → PROCESSING (batch worker) → aiEnabled=true, status=IDLE
```

Real-time: when `aiEnabled`, each SUBMITTED inspection enqueues `generate-embedding`.

## Data flow

```mermaid
flowchart LR
  Upload[PowerSync upload SUBMITTED] --> Boss[pg-boss]
  Activate[POST /api/ai/activate] --> Boss
  Boss --> EmbedWorker[generate-embedding]
  Boss --> BatchWorker[batch-vectorize-org]
  EmbedWorker --> PG[(PostgreSQL pgvector)]
  Query[POST /api/ai/query] --> Mastra[Mastra agent]
  Mastra --> PG
```
