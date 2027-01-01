# Packages — codebase inventory index

Monorepo workspaces under `packages/` (excluding nested `domains/*` and `features/*/*` — those have dedicated inventories).

Dependency tiers and ESLint boundaries: [ARCHITECTURE.md](../../../ARCHITECTURE.md).

## Domain and feature inventories

| Area | Document |
| ---- | -------- |
| Business domains (`@repo/domain-*`) | [domains/CODEBASE_INVENTORY.md](./domains/CODEBASE_INVENTORY.md) |
| UI feature widgets (`@repo/feature-*`) | [features/CODEBASE_INVENTORY.md](./features/CODEBASE_INVENTORY.md) |

## Platform tier (L0)

| Path | Package | Purpose | Start here |
| ---- | ------- | ------- | ---------- |
| `packages/shared/` | `@repo/shared` | HTTP client, headless config, React Query provider, cross-cutting Zod | `src/http.ts`, `src/headless-config.ts` |
| `packages/auth/` | `@repo/auth` | Better Auth factory + plugins (mounted in API only) | `src/create-auth.ts`, `src/index.ts` |
| `packages/database/` | `@repo/database` | Prisma schema, migrations, client export | `prisma/schema.prisma`, `src/index.ts` |
| `packages/ui/` | `@repo/ui` | Web/desktop shadcn (Radix) primitives | `src/components/`, `components.json` |
| `packages/ui-mobile/` | `@repo/ui-mobile` | React Native + Uniwind primitives | `src/components/` |
| `packages/theme/` | `@repo/theme` | Design tokens, presets, `theme:build` | `src/presets/`, `README.md` |
| `packages/email/` | `@repo/email` | React Email templates + render helpers | `emails/`, `src/index.ts` |
| `packages/rag-engine/` | `@repo/rag-engine` | Shared RAG retrieval + embedding ports | See [rag-engine](#rag-engine) below |

**Rule:** Domains must not import `@repo/ui` or `@repo/ui-mobile`. Apps import platform + domains per boundary table in ARCHITECTURE.

### rag-engine

**Package:** `@repo/rag-engine` · **Path:** `packages/rag-engine/`

**Exports** ([package.json](../../../packages/rag-engine/package.json)):

- `.` — package entry (`src/index.ts`)
- `./retrieval` — `queryAnalysisContexts`, context formatting helpers (`src/retrieval/`)
- `./ports` — `RagEmbeddingModel` and retrieval context types (`src/ports/`)

**Callers (allowed today):**

| Consumer | Path | Use |
| -------- | ---- | --- |
| API Mastra | `apps/api/src/mastra/tools/vector-rag.ts` | Production RAG tool |
| Eval harness | `eval/rag/lib/collect-sample.ts` | Golden-set retrieval sampling |
| API eval deps | `apps/api/src/lib/rag-eval-deps.ts` | Port types for eval wiring |

**Boundaries**

- `apps/web`, `apps/mobile`, and `@repo/feature-*` must **not** import `@repo/rag-engine` (server/eval only).
- Domain packages stay free of RAG engine imports; AI contracts live in `@repo/domain-ai-analysis`.
- Align with [.cursor/rules/rag-evaluation.mdc](../../../.cursor/rules/rag-evaluation.mdc).

**Change guide**

- Retrieval or embedding behavior → `packages/rag-engine` + `apps/api/src/mastra/tools/vector-rag.ts`; revectorize demo if needed (`bun run seed:mining-demo:revectorize`); run `bun run rag:eval` per [docs/testing/rag-evaluation.md](../../testing/rag-evaluation.md).

A dedicated `packages/platform/CODEBASE_INVENTORY.md` is unnecessary until new first-party callers appear outside `apps/api` and `eval/rag`.

_last verified: 2026-12-22_