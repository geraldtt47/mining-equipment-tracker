# RAG eval — ConMon layout (DDA)

Adapted from helpdesk-app. Operator guide: [docs/testing/rag-evaluation.md](../../docs/testing/rag-evaluation.md).

## Zones

| Layer           | Path                                | RAG role                       | Eval may import?                          |
| --------------- | ----------------------------------- | ------------------------------ | ----------------------------------------- |
| Presentation    | `apps/web`, `packages/features/*`   | HTTP to API only               | **No** `rag-engine`                       |
| Domain client   | `@repo/domain-ai-analysis`          | Hooks/schemas                  | **No**                                    |
| Infrastructure  | `@repo/rag-engine`                  | `queryAnalysisContexts`        | **Yes** in `collect-sample.ts`            |
| API composition | `apps/api/src/lib/rag-eval-deps.ts` | Embeddings + org + prisma bind | **Yes** only via `lib/production-deps.ts` |
| Tooling         | `eval/rag/`                         | Ragas CLI                      | Root scripts                              |

## Production coupling

1. `production-deps.ts` → `ragEvalEmbeddingModel`, `ragEvalPrisma`, `resolveRagEvalOrganizationId`.
2. `collect-sample.ts` → `queryAnalysisContexts` with per-case `sectionId` / `dateFrom` / `dateTo`.
3. Answer LLM uses numbered excerpts only; empty contexts → escalation string.

## Corpus refresh (ConMon)

No markdown KB import. After embedding or retrieval changes:

```bash
bun run seed:mining-demo:revectorize
bun run rag:eval
```

## ESLint

`import/no-restricted-paths` blocks `@repo/rag-engine` from presentation apps and feature packages.
