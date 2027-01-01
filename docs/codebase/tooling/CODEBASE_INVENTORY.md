# Tooling — codebase inventory

**Audience:** Maintainers of scaffold templates, eval harnesses, repo scripts, and agent graph tooling.

**Covers:** `template-kit/`, `eval/`, root `scripts/`, `plans/`, generated `graphify-out/`.

**Excludes:** Husky/CI (see [root/CODEBASE_INVENTORY.md](../root/CODEBASE_INVENTORY.md)), application runtime code.

## Related docs

- [docs/template-kit.md](../../template-kit.md)
- [template-kit/README.md](../../../template-kit/README.md)
- [eval/rag/README.md](../../../eval/rag/README.md)
- [docs/testing/rag-evaluation.md](../../testing/rag-evaluation.md)
- [plans/README.md](../../../plans/README.md)
- [.cursor/rules/graphify.mdc](../../../.cursor/rules/graphify.mdc)

## Table of contents

1. [Overview](#overview)
2. [Annotated tree](#annotated-tree)
3. [Folder guide (L0)](#folder-guide-l0)
4. [Key files (L1)](#key-files-l1)
5. [Core file guide](#core-file-guide)

## Overview

- **`template-kit/`** — Sources for `bun run template:install` (AI docs, Cursor rules, compose/devops templates).
- **`eval/rag/`** — Local RAG quality harness; `bun run rag:eval*` root scripts.
- **`scripts/`** — Docker infra helpers, AI doc sync, icon generation, prototype token sync.
- **`plans/`** — Feature ADRs; link from implementation plan, do not duplicate API tables.
- **`graphify-out/`** — Optional **generated** AST/graph output for agents; rebuild with graphify, never hand-edit inventory inside it.

## Annotated tree

```text
template-kit/
├── scripts/install-kit.ts
├── docs/product/*.template.md
├── cursor/rules/
└── devops/

eval/rag/
├── run.ts
├── lib/
├── datasets/
└── README.md

scripts/
├── sync-ai-instructions.ts
├── docker-infra-*.ts
└── lint-pre-push.ts

plans/<feature-slug>/
graphify-out/          # generated — optional
```

## Folder guide (L0)

| Path | Purpose | Start here |
| ---- | ------- | ---------- |
| `template-kit/scripts/` | Install kit into another repo | `install-kit.ts` |
| `template-kit/docs/` | Product + codebase templates | `docs/product/`, `docs/codebase/` |
| `template-kit/cursor/rules/` | Rule templates for forks | Copied on install |
| `eval/rag/` | RAG eval CLI + metrics | `run.ts`, `README.md` |
| `scripts/` | Monorepo maintenance | Root `package.json` script names |
| `plans/` | Feature decisions | `plans/<slug>/decisions.md` |
| `graphify-out/` | Code graph wiki/json | `graphify query` / `graphify update` |

## Key files (L1)

- **`template-kit/scripts/install-kit.ts`** — Renders templates; copies Cursor rules and product docs.
- **`scripts/sync-ai-instructions.ts`** — Keeps `AGENTS.md` and Copilot instructions aligned (`bun run sync:ai-docs`).
- **`eval/rag/run.ts`** — Entry for RAG evaluation batches.
- **`scripts/lint-pre-push.ts`** — Pre-push gate (full or scoped lint).

## Core file guide

**Core guide coverage: 0 files**

_last verified: 2026-12-22_