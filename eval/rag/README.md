# ConMon RAG evaluation (`eval/rag`)

Local-only Ragas harness for Manager AI retrieval quality. Not a CI gate.

## Quick start

```bash
bun run rag:eval:mock          # no DATABASE_URL
bun run rag:eval:test          # unit tests
bun --env-file .env eval/rag/run.ts   # live (mining demo + vectors)
```

Live run needs mining demo embeddings. See [docs/testing/rag-evaluation.md](../../docs/testing/rag-evaluation.md).

## Layout

- `run.ts` — CLI pipeline
- `lib/production-deps.ts` — **only** import from `apps/api` KB wiring
- `lib/collect-sample.ts` — `@repo/rag-engine` retrieval + answer LLM
- `datasets/conmon-golden.json` — golden questions

Outputs: `eval/rag/output/` (gitignored).

## DDA

| Layer                                            | May import `@repo/rag-engine`? |
| ------------------------------------------------ | ------------------------------ |
| `apps/web`, `apps/mobile`, `packages/features/*` | **No**                         |
| `apps/api`, `eval/rag`, `packages/rag-engine`    | **Yes**                        |

See [PORTING.md](./PORTING.md) for the full zone map.
