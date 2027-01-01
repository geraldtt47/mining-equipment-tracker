# Root — codebase inventory

**Audience:** Anyone changing repo-wide tooling, CI, workspace layout, or agent rules.

**Covers:** Top-level directories and root config files that govern the monorepo.

**Excludes:** Per-app source (see [apps/README.md](../apps/README.md)), domain logic (see [packages/domains/CODEBASE_INVENTORY.md](../packages/domains/CODEBASE_INVENTORY.md)), full deployment runbooks ([docs/deployment/](../../deployment/)).

## Related docs

- [ARCHITECTURE.md](../../../ARCHITECTURE.md) — tier topology
- [AGENTS.md](../../../AGENTS.md) — agent commands and Fallow task map
- [docs/codebase/README.md](../README.md) — inventory hub

## Table of contents

1. [Overview](#overview)
2. [Annotated tree](#annotated-tree)
3. [Folder guide (L0)](#folder-guide-l0)
4. [Key files (L1)](#key-files-l1)
5. [Core file guide](#core-file-guide)

## Overview

- Bun + Turborepo monorepo; workspaces in root `package.json` (`apps/*`, `packages/*`, `packages/domains/*`, `packages/features/*/*`, `e2e`).
- Postgres + Express + PowerSync product shape (no Convex).
- Quality gates: Husky pre-commit (Oxlint + Oxfmt), pre-push lint script, GitHub Actions CI.
- Agent context: `AGENTS.md`, `.cursor/rules/`, optional generated `graphify-out/` (do not hand-edit).
- Product docs live under `docs/product/`; feature ADRs under `plans/`.

## Annotated tree

```text
asset-conmon-tracker/
├── apps/                 # Tier 1 applications
├── packages/             # Platform + domains + features
├── compose/              # Docker Compose stacks
├── infra/                # Optional AWS local CDK
├── e2e/                  # Playwright workspace
├── eval/                 # RAG evaluation harness
├── scripts/              # Root automation (docker infra, sync ai docs)
├── template-kit/         # Fork/scaffold templates
├── plans/                # Feature ADRs
├── docs/                 # Product, deployment, manual, codebase/
├── .cursor/rules/        # Cursor agent rules
├── .github/workflows/    # CI / deploy
├── .husky/               # Git hooks
└── package.json          # Workspace root scripts
```

## Folder guide (L0)

| Path | Purpose | Start here |
| ---- | ------- | ---------- |
| `apps/` | Application shells (web, api, mobile, …) | [apps/README.md](../apps/README.md) |
| `packages/` | Shared platform, domains, features | [packages/README.md](../packages/README.md) |
| `compose/` | Local/prod Docker services | [compose/CODEBASE_INVENTORY.md](../compose/CODEBASE_INVENTORY.md) |
| `infra/` | LocalStack CDK demo | [infra/CODEBASE_INVENTORY.md](../infra/CODEBASE_INVENTORY.md) |
| `e2e/` | Playwright tests + test DB scripts | [e2e/README.md](../../../e2e/README.md) |
| `eval/` | Offline RAG quality runs | [eval/rag/README.md](../../../eval/rag/README.md) |
| `scripts/` | Repo maintenance CLIs | `package.json` scripts referencing `scripts/` |
| `template-kit/` | `template:install` sources | [template-kit/README.md](../../../template-kit/README.md) |
| `plans/` | Feature-level decisions | [plans/README.md](../../../plans/README.md) |
| `docs/` | Human + agent documentation | [docs/product/README.md](../../product/README.md) |
| `.cursor/rules/` | Cursor rules (scoped + global) | `dda-architecture.mdc`, `eslint-precommit.mdc` |
| `.github/` | CI/CD workflows | `.github/workflows/ci.yml` |
| `.husky/` | `pre-commit`, `pre-push` | [lint-staged.config.js](../../../lint-staged.config.js) |
| `graphify-out/` | **Generated** code graph (optional) | Run graphify; do not edit by hand |

## Key files (L1)

- **`package.json`** — Root scripts (`bun dev`, `docker:infra:*`, `ci:local`, `lint:fast`, workspace filters).
- **`turbo.json`** — Pipeline tasks and cache keys for `build`, `lint`, `test`, `typecheck`.
- **`eslint.config.mjs`** / **`eslint.shared.mjs`** — Tier boundaries (`eslint-plugin-boundaries`), client-app DB bans.
- **`.oxlintrc.json`** — Fast pre-commit linter; mirrors key import restrictions.
- **`lint-staged.config.js`** — Staged-file Oxlint + Oxfmt.
- **`codecov.yml`** — Coverage upload paths for web, api, domains.
- **`CONTEXT.md`** — Short agent orientation (paired with AGENTS).
- **`bun.lock`** — Lockfile; use `bun install` at root.

## Core file guide

**Core guide coverage: 0 files** (root zone documents configs at L1 only; app/server control plane lives under `apps/*` inventories).

_last verified: 2026-12-22_