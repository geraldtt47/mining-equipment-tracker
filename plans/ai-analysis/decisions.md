# Decisions — ai-analysis

| Date | Decision | Rationale | Alternatives considered |
|------|----------|-----------|-------------------------|
| 2026-08-20 | Embedding model `text-embedding-3-small` (1536 dims) | Matches existing `Inspection.embedding vector(1536)` column from Phase 3 | Larger models, local embeddings |
| 2026-08-20 | OpenAI via AI SDK (`OPENAI_API_KEY`) | Standard provider; Mastra integrates with AI SDK | Azure OpenAI, Ollama |
| 2026-08-20 | Mastra in `apps/api/src/mastra/` | Matches system-architecture; no new package tier | `packages/ai`, LangChain |
| 2026-08-20 | pgvector writes only via `$executeRaw` | Prisma `Unsupported("vector(1536)")` type | Prisma native vector support |
| 2026-08-20 | Org-scoped `OrganizationAiSetting` (1:1 with Organization) | Single-tenant deployment; one activation per org | Per-site AI settings |
| 2026-08-20 | `aiEnabled` defaults `false`; nav hidden until batch completes | MVP constraint — ship dormant | Auto-enable on deploy |
| 2026-08-20 | `embedding` excluded from PowerSync sync rules | Server-only; large vectors; no client need | Sync embeddings to SQLite |
| 2026-08-20 | Non-streaming JSON for `POST /api/ai/query` | Simpler MVP chat UI | SSE streaming |
