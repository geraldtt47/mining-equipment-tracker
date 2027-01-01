# @repo/knowledge-base (template scaffold)

Portable **RAG ingest** domain with swappable infrastructure ports, headless admin hooks, and Prisma persistence.

**Recommended:** copy the live `packages/knowledge-base/` tree from RozeBud after `template:install` — this scaffold documents the portable shape.

## Exports

| Subpath | Role |
|---------|------|
| `.` | Schemas, env flags, port interfaces |
| `./headless` | `KbIngestAdapter`, `useKbSources`, `useKbUpload`, `useKbScrapedUrls` |
| `./vectors` | `getVectorProvider`, pgvector Mastra adapter, Astra/Pinecone stubs, `queryKnowledgeBase` |
| `./ingest` | `runChunkDocumentJob`, `runScrapeUrlJob`, payload types, dependency injection |
| `./persistence` | `KnowledgeBaseRepository` port, `createPrismaKnowledgeBaseRepository` |

## Environment flags

| Port | Env | Default |
|------|-----|---------|
| Vector store | `VECTOR_PROVIDER` | `pgvector` |
| Object storage | `STORAGE_PROVIDER` | `minio` (via `@repo/storage`) |
| Job queue | `KB_QUEUE_PROVIDER` | `pg-boss` |
| Embeddings | `EMBEDDING_MODEL` | `openai/text-embedding-3-small` |
| Document extraction | `DOCUMENT_EXTRACTION_PROVIDER` | `local` (via `@repo/document-extraction`; opt-in `docling`) |

## Headless contract

```ts
export interface KbIngestAdapter {
  listSources, uploadPdf, addUrls, subscribeProgress, deleteSource, retrySource
}
```

## Testing (`@repo/knowledge-base`)

| Layer | KB persistence | Tooling |
|-------|----------------|---------|
| Unit | Mock `KnowledgeBaseRepository` | `bun:test` |
| Component | MSW on `/api/kb/sources` | Vitest + RTL |
| E2E | Real ingest pipeline | Playwright + **dedicated Postgres test DB** |

E2E uploads without test DB isolation appear in the admin sources table. See [docs/testing/e2e-test-database.md](../../docs/testing/e2e-test-database.md).

## Web adapter pattern (RozeBud)

Apps keep thin wiring — package owns orchestration:

| App file | Role |
|----------|------|
| `lib/web-kb-repository.ts` | `createPrismaKnowledgeBaseRepository()` singleton |
| `lib/web-kb-ingest-deps.ts` | Vector store, embedding model, object storage, repository for ingest workers |
| `lib/chunk-document-worker.ts` | pg-boss wrapper calling `runChunkDocumentJob` from `./ingest` |
| `lib/scrape-url-worker.ts` | pg-boss wrapper calling `runScrapeUrlJob` from `./ingest` |
| `app/api/kb/**` | Auth + `webKnowledgeBaseRepository`; no business logic |

Wire pgvector via `getVectorProvider({ pgvector: pgVectorStore })` from `apps/*/mastra/infra`.

See [template-extraction-plan.md](../../template-extraction-plan.md) TE-3 / TE-4.
