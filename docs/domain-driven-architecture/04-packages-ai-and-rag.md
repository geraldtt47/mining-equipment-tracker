# 04 — AI, RAG, and Mastra

## Definition

**AI features** split across **shared packages** (prompts, RAG ports, extraction) and **per-deployable Mastra runtimes** wired to one Postgres database each. Apps never embed Mastra directly; they call HTTP/chat APIs or product headless hooks.

## Simple analogy

Recipes and ingredients live in the **pantry** (`packages/`). Each kitchen station that serves a different menu line runs its own **oven** (`apps/*/mastra`) connected to that station’s pantry inventory (one DB).

## Template default

| Layer                       | Location                                                          | Role                                                                                   |
| --------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Shared prompts / models     | [`packages/ai`](../packages/ai)                                   | Portable prompts and model IDs — no `Mastra()` instance                                |
| RAG / KB                    | [`packages/knowledge-base`](../packages/knowledge-base)           | Ingest ports, vectors, `./headless` admin                                              |
| Document text               | [`packages/document-extraction`](../packages/document-extraction) | `DOCUMENT_EXTRACTION_PROVIDER` (`local`, `docling`, `mock`)                            |
| Product agents/tools        | `packages/<product>-core` (optional)                              | Factories imported by app `mastra/index.ts`                                            |
| **Mastra runtime**          | `apps/<shell>/mastra/`                                            | `new Mastra({ agents, workflows, vectors, storage })`, `infra.ts` → one `DATABASE_URL` |
| Marketing runtime (planned) | `apps/marketing/mastra`                                           | `MARKETING_DATABASE_URL` — MP-8                                                        |

**“Mastra per app”** = one runtime per **database boundary**, not “no shared packages.”

```mermaid
flowchart TB
  subgraph packages [packages]
    AI["@repo/ai"]
    KB["@repo/knowledge-base"]
    DE["@repo/document-extraction"]
    Core["@product/core"]
  end
  subgraph runtime [apps slash mastra]
    Index["mastra/index.ts"]
    Infra["infra.ts"]
  end
  AI --> Index
  KB --> Index
  DE --> Index
  Core --> Index
  Infra --> Index
```

Split template: when product is `apps/dashboard` + `apps/api`, document Mastra under the process that owns product `DATABASE_URL` (e.g. `apps/api/mastra`).

## Provider switches

| Env                            | Package                     | Notes                                                                                                                              |
| ------------------------------ | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `VECTOR_PROVIDER`              | `@repo/knowledge-base`      | `pgvector` default; re-index on change                                                                                             |
| `DOCUMENT_EXTRACTION_PROVIDER` | `@repo/document-extraction` | Docling optional — [docs/deployment/docling-serve.md](../deployment/docling-serve.md)                                              |
| pgvector                       | Per logical DB              | `CREATE EXTENSION vector` on `*_app`, `*_marketing` when needed — [06-postgres-multi-database.md](./06-postgres-multi-database.md) |

## Ingest pipeline (KB)

Upload → `@repo/storage` → queue → extract → chunk → embed → pgvector → **SSE progress** to admin UI. Headless: `@repo/knowledge-base/headless`.

## Add knowledge base mid-project

1. Read this module + [06-postgres-multi-database.md](./06-postgres-multi-database.md) (pgvector on app DB).
2. Enable golden module in preset / `CAPABILITIES.md`.
3. Wire app ingest adapter (see RozeBud `apps/web` pattern) — ports in package, glue in app.
4. Add Mastra tools that call KB search — tools in `packages/` or product-core, register in `apps/*/mastra`.
5. Document env: storage, extraction provider, `DATABASE_URL`.

## Optional reference (RozeBud)

- Runtime: [`apps/web/mastra`](../apps/web/mastra); `bun run mastra` from `apps/web`.
- `@repo/ai` models file still thin; prompts live in agents today.

## ConMon (Asset Conmon Tracker)

- **Mastra runtime:** `apps/api` only (pg-boss worker, RAG eval harness) — not per-shell `apps/web/mastra`.
- **Shared AI packages:** No `packages/ai` or `packages/knowledge-base` in MVP; tools and agents live beside Express routes under `apps/api`.
- **Vectors:** pgvector in the single app database (`conmon` / `conmon_test` for E2E) — see [06-postgres-multi-database.md](./06-postgres-multi-database.md) (ConMon subsection).
- **Clients:** Call HTTP APIs; domain logic stays in `@repo/domain-ai-analysis` and related packages.

Hub layout: [20-conmon-reference-layout.md](./20-conmon-reference-layout.md).

## Checklist

- [ ] No `packages/mastra` singleton runtime for multi-DB topology
- [ ] Portable agent/tool code in packages; wiring in `apps/*/mastra`
- [ ] Separate `OTEL_SERVICE_NAME` / Langfuse per runtime
- [ ] Marketing agents use `MARKETING_DATABASE_URL`, not app KB tables

## Related

- [06-postgres-multi-database.md](./06-postgres-multi-database.md)
- [packages/knowledge-base/README.md](../packages/knowledge-base/README.md)
- [plans/marketing-payload/](../../plans/marketing-payload/) — MP-8 Mastra marketing
