# RAG evaluation (ConMon)

Measure Manager AI **retrieval + excerpt-based answers** with [`@ikrigel/ragas-lib-typescript`](https://www.npmjs.com/package/@ikrigel/ragas-lib-typescript). The harness scores the same pgvector path as production: `@repo/rag-engine` `queryAnalysisContexts` with embeddings from [`apps/api/src/lib/rag-eval-deps.ts`](../../apps/api/src/lib/rag-eval-deps.ts).

## Prerequisites

1. Local infra: `bun run docker:infra:up`, migrations applied.
2. Mining demo with embeddings: `bun run seed:mining-demo` then `bun run seed:mining-demo:revectorize` (or `seed:mining-demo:full`).
3. `DATABASE_URL` in root `.env` for live eval (not required for mock).
4. Provider API keys for judge and answer LLMs (unless `--mock`).

## Commands

| Command                      | Purpose                                                      |
| ---------------------------- | ------------------------------------------------------------ |
| `bun run rag:eval`           | Full metrics + live DB                                       |
| `bun run rag:eval:retrieval` | Context precision/recall only                                |
| `bun run rag:eval:mock`      | Smoke run without Postgres or live LLM spend (mock judge)    |
| `bun run rag:eval:report`    | Regenerate HTML/CSV/JSON from `eval/rag/output/results.json` |
| `bun run rag:eval:test`      | Harness unit tests                                           |

### CLI flags

- `--dataset <path>` — default: `eval/rag/datasets/conmon-golden.json`
- `--results <path>` — for `--report-only`
- `--mock` — mock judge + mock retrieval samples
- `--retrieval-only` — skip answer LLM; score context metrics only
- `--judge-provider` / `--answer-provider` — override env providers
- `--concurrency <n>` — judge parallelism (default 3)

## Judge and answer providers (env)

| Variable                   | Purpose                                        | Default                                       |
| -------------------------- | ---------------------------------------------- | --------------------------------------------- |
| `RAG_EVAL_JUDGE_PROVIDER`  | `openai` \| `gemini` \| `perplexity` \| `mock` | `openai`                                      |
| `RAG_EVAL_ANSWER_PROVIDER` | same                                           | `openai`                                      |
| `RAG_EVAL_JUDGE_MODEL`     | Judge model id                                 | Provider default                              |
| `RAG_EVAL_ANSWER_MODEL`    | Answer model id                                | `AI_DEFAULT_ANALYSIS_MODEL` or `OPENAI_MODEL` |
| `RAG_EVAL_TOP_K`           | Retrieval depth                                | `5`                                           |
| `RAG_EVAL_PASS_THRESHOLD`  | Pass narrative threshold                       | `7`                                           |
| `RAG_EVAL_QUIET`           | `1` = no terminal spinner                      | off                                           |
| `RAG_EVAL_ORGANIZATION_ID` | Optional org override                          | Demo org from seed helper                     |

OpenAI judge/answer paths use Chat Completions with `max_completion_tokens` for gpt-5/o-series models.

## Output artifacts

Written under `eval/rag/output/` (gitignored):

| File                                         | Description                         |
| -------------------------------------------- | ----------------------------------- |
| `results.json`                               | Raw Ragas payload                   |
| `results-with-glossary.json`                 | Results + interpretation + glossary |
| `report.html` / `report.csv` / `report.json` | Library reports                     |
| `metrics-reference.md`                       | Metric glossary                     |

The CLI prints a pass/fail narrative (overall vs threshold, weakest metric, lowest three questions).

## Metrics

| Metric                | Scale | Meaning                                       |
| --------------------- | ----- | --------------------------------------------- |
| **Faithfulness**      | 0–10  | Answer grounded in retrieved excerpts         |
| **Relevance**         | 0–10  | Addresses the question                        |
| **Coherence**         | 0–10  | Clear manager-ready wording                   |
| **Context precision** | 0–1   | Retrieved chunks are on-topic                 |
| **Context recall**    | 0–1   | Retrieval covers what the golden answer needs |

## When to re-run

- After embedding text, knowledge chunks, or `@repo/rag-engine` retrieval logic changes → `bun run seed:mining-demo:revectorize` then `bun run rag:eval`.
- After golden or mining demo changes → update [`eval/rag/datasets/conmon-golden.json`](../../eval/rag/datasets/conmon-golden.json).

## Not in PR CI

Live eval calls LLM APIs and Postgres. Use `bun run rag:eval:mock` and `bun run rag:eval:test` locally.

## Related

- Operator guide: [`eval/rag/README.md`](../../eval/rag/README.md)
- [mining-demo-seed.md](../product/mining-demo-seed.md)
- [plans/ai-analysis/README.md](../../plans/ai-analysis/README.md)
