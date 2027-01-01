# @repo/document-extraction (template scaffold)

Portable **document conversion** before RAG chunking — provider switch like `@repo/storage`.

**Recommended:** copy the live `packages/document-extraction/` tree from RozeBud after `template:install`.

## Providers

| Provider | Env | Notes |
|----------|-----|--------|
| `local` (default) | `DOCUMENT_EXTRACTION_PROVIDER=local` | pdf-parse, mammoth, markdown |
| `docling` | `docling` | `docling-sdk` + `DOCLING_SERVE_URL` + **required** `DOCLING_SERVE_API_KEY` |
| `mock` | `mock` | Tests |

## Wire into knowledge-base

```ts
import { getDocumentConverter } from "@repo/document-extraction";

documentConverter: getDocumentConverter(),
```

Opt-in Docling Serve: [devops/docker/docker-compose.docling.template.yml](../../devops/docker/docker-compose.docling.template.yml).
