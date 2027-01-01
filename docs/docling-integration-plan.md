# Docling Integration Plan — RozeBud KB Pipeline

> Phase 1 shipped via `@repo/document-extraction` (default `local`; opt-in `docling`).
> Last updated: 2026-07-11

---

## Overview

Document conversion for RAG ingest is packaged as **`@repo/document-extraction`**
with a provider switch (same pattern as `@repo/storage` / `@repo/mail`):

| Provider | Env | Role |
|----------|-----|------|
| `local` (default) | `DOCUMENT_EXTRACTION_PROVIDER=local` | `pdf-parse`, `mammoth`, UTF-8 markdown |
| `docling` | `DOCUMENT_EXTRACTION_PROVIDER=docling` | [`docling-sdk`](https://www.npmjs.com/package/docling-sdk) → [docling-serve](https://github.com/docling-project/docling-serve) |
| `mock` | `DOCUMENT_EXTRACTION_PROVIDER=mock` | Deterministic fixtures for tests |

`@repo/knowledge-base` chunk-document jobs inject `documentConverter` from
`getDocumentConverter()`. Chunk → embed → index stay unchanged (`MDocument`,
OpenAI embeddings, pgvector).

**Phase 1 scope:** file uploads (PDF / Markdown / DOCX) only.  
**Out of scope:** Puppeteer URL scrape replacement, Docling MCP / Mastra agent tools,
Docling hybrid chunker.

---

## Architecture

```
pg-boss chunk-document worker
  → download from MinIO/S3 (@repo/storage)
  → documentConverter.convert()   ← @repo/document-extraction
       local  → pdf-parse / mammoth / fs
       docling → docling-sdk → docling-serve :5001 (X-Api-Key)
  → MDocument chunk (unchanged)
  → embed + pgvector upsert (unchanged)
```

---

## Environment

```env
DOCUMENT_EXTRACTION_PROVIDER=local
# When provider=docling:
# DOCLING_SERVE_URL=http://localhost:5001
# DOCLING_SERVE_API_KEY=   # required; match docling-serve DOCLING_SERVE_API_KEY
```

Documented in [`apps/web/.env.example`](../apps/web/.env.example) and
[`docs/deployment/docling-serve.md`](./deployment/docling-serve.md).

---

## Opt-in Docling Serve

Compose fragment:
[`template-kit/devops/docker/docker-compose.docling.template.yml`](../template-kit/devops/docker/docker-compose.docling.template.yml)

- Image: `quay.io/docling-project/docling-serve-cpu` (~4.4 GB disk)
- `DOCLING_SERVE_ENABLE_UI=false`
- `DOCLING_SERVE_API_KEY` required
- Not part of default RozeBud `docker-compose.yml`

---

## Key packages

| Package | Purpose |
|---------|---------|
| [`docling-sdk`](https://www.npmjs.com/package/docling-sdk) | TypeScript client (`apiKey` → `X-Api-Key`) |
| [`docling-serve`](https://github.com/docling-project/docling-serve) | Python REST API wrapping Docling |

---

## Files (Phase 1)

| Path | Role |
|------|------|
| `packages/document-extraction/` | Port + `local` / `docling` / `mock` providers |
| `packages/knowledge-base/src/ingest/chunk-document.ts` | Uses `documentConverter` |
| `apps/web/lib/web-kb-ingest-deps.ts` | `getDocumentConverter()` wiring |

Removed from `apps/web`: `extract-document-text.ts`, `extractTextFromPDF.ts`, `extractTextFromDocx.ts`.

---

## What stays unchanged

| Layer | Why |
|-------|-----|
| Job queue (pg-boss) | Still enqueues `chunk-document` / `scrape-url` |
| URL scrape (Puppeteer) | Phase 2 |
| Embedding / pgvector / Prisma KB models | Unchanged |
| Headless KB hooks / API routes | Unchanged |

---

## Deferred

- Docling for URL ingest (`http_sources`) with Puppeteer fallback
- Docling MCP for Mastra agents (ad-hoc convert in chat)
- Docling hybrid chunker (keep `MDocument` recursive chunking)

---

## RAG quality (when using `docling`)

- Table structure, reading order, OCR for scans, heading hierarchy
- Requires docling-serve sidecar + API key; larger disk/RAM than `local`
