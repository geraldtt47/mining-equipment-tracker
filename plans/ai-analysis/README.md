# AI analysis

Natural-language inspection analytics with pgvector embeddings and Mastra agents.

## Goal

Ship org-scoped AI activation, embedding workers (real-time + batch backfill), and a Manager/Admin chat UI for SQL aggregates and semantic RAG over submitted inspections. Feature ships **disabled by default** (`aiEnabled = false`) until Admin/Manager activates vectorization.

## Status

| Field          | Value                                                                                         |
| -------------- | --------------------------------------------------------------------------------------------- |
| **Phase**      | Phase 5 — [project-implementation-plan.md](../../docs/product/project-implementation-plan.md) |
| **Owner**      | ConMon MVP                                                                                    |
| **Depends on** | Phase 3 (inspections), Phase 4 (pg-boss workers)                                              |

## Documents in this folder

| File                                 | Purpose                                                   |
| ------------------------------------ | --------------------------------------------------------- |
| [decisions.md](./decisions.md)       | Embedding model, Mastra location, pgvector write strategy |
| [architecture.md](./architecture.md) | Workers, state machine, API boundaries                    |

## Links

- [system-architecture.md § AI activation](../../docs/product/system-architecture.md)
- [project-user-flows.md § AI Analysis](../../docs/product/project-user-flows.md)
- [RAG evaluation harness](../../docs/testing/rag-evaluation.md) — `bun run rag:eval` / `rag:eval:mock`
