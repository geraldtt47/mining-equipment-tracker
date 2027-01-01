# Docling Serve (opt-in)

High-quality document conversion for `@repo/document-extraction` when
`DOCUMENT_EXTRACTION_PROVIDER=docling`.

RozeBud defaults to `local` (`pdf-parse` / `mammoth`) and does **not** start
Docling Serve in the main [`docker-compose.yml`](../../docker-compose.yml).

## Quick start

```bash
# Generate a shared API key
export DOCLING_SERVE_API_KEY="$(openssl rand -hex 32)"

# Start the CPU image (~4.4 GB on disk; models cache on first run)
docker compose -f template-kit/devops/docker/docker-compose.docling.template.yml up -d
```

In `apps/web/.env`:

```env
DOCUMENT_EXTRACTION_PROVIDER=docling
DOCLING_SERVE_URL=http://localhost:5001
DOCLING_SERVE_API_KEY=<same value as DOCLING_SERVE_API_KEY on the container>
```

`@repo/document-extraction` uses [`docling-sdk`](https://www.npmjs.com/package/docling-sdk)
and sends the key as the `X-Api-Key` header. Conversion fails fast if the key is missing.

## Security

| Setting | Value |
|---------|--------|
| `DOCLING_SERVE_ENABLE_UI` | `false` (do not expose `/ui` in production) |
| `DOCLING_SERVE_API_KEY` | Required; same secret on server and app |

Keep Docling on a private network when possible. Do not put the API key in
client bundles — only pg-boss / server workers call the converter.

## What it does / does not do

- **Does:** PDF / DOCX / Markdown → high-quality text for KB chunk → embed → index
- **Does not:** Replace Puppeteer URL scrape (Phase 2), Docling MCP for Mastra agents, or default local compose

See also: [docling-integration-plan.md](../docling-integration-plan.md),
[`@repo/document-extraction` README](../../packages/document-extraction/README.md).
