# Features — codebase inventory

**Audience:** Developers extracting or building **presentation widgets** that compose domain hooks + `@repo/ui` / `@repo/ui-mobile`.

**Covers:** `packages/features/*/*` workspaces.

**Excludes:** Domain schemas/services (see [domains/CODEBASE_INVENTORY.md](../domains/CODEBASE_INVENTORY.md)); pages still living in `apps/web/src` (most MVP UI).

## Related docs

- [ARCHITECTURE.md](../../../../ARCHITECTURE.md) — feature tier rules (no cross-feature imports)
- [domains/CODEBASE_INVENTORY.md](../domains/CODEBASE_INVENTORY.md)

## Table of contents

1. [Overview](#overview)
2. [Annotated tree](#annotated-tree)
3. [Folder guide (L0)](#folder-guide-l0)
4. [Key files (L1)](#key-files-l1)
5. [Core file guide](#core-file-guide)

## Overview

- Features are **smart UI** packages: they may import matching `@repo/domain-*`, `@repo/shared`, and platform UI—not other features.
- ConMon currently has one extracted feature: **assignments (web)**.
- MVP screens largely remain in `apps/web/src/pages/`; new reusable widgets should land here over time.

## Annotated tree

```text
packages/features/
└── assignments/
    └── web/                    # @repo/feature-web-assignments
        ├── src/widgets/
        └── package.json
```

## Folder guide (L0)

| Path | Package | Purpose | Start here |
| ---- | ------- | ------- | ---------- |
| `assignments/web/` | `@repo/feature-web-assignments` | Web assignment widgets | `src/widgets/index.ts` |

## Key files (L1)

- **`packages/features/assignments/web/package.json`** — Export surface: `./widgets` → `src/widgets/index.ts`.
- **`src/widgets/index.ts`** — Public widget exports consumed by `apps/web` (when wired).

## Core file guide

**Core guide coverage: 1 file**

### `packages/features/assignments/web/src/widgets/index.ts`

- **Role** — Public export barrel for assignment-related composed widgets.
- **Entry points** — Re-exported widget components (L3: names only in source).
- **Control flow** — Widgets call `@repo/domain-assignments/api` and `@repo/domain-hierarchy/api`; render with `@repo/ui`.
- **Change guide** — New assignment UI shared across routes → add widget here; keep Zod in domain package.
- **Boundaries** — Feature tier: may not import other `packages/features/*`; no `@repo/database`.

_last verified: 2026-12-22_