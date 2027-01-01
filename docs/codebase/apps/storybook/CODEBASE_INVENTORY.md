# Storybook web (`apps/storybook`) — codebase inventory

**Audience:** Designers and developers cataloging `@repo/ui` components.

**Covers:** `@repo/storybook` workspace.

**Excludes:** Component implementation source ([packages/ui](../../../../packages/ui/)); native catalog ([storybook-native/CODEBASE_INVENTORY.md](../storybook-native/CODEBASE_INVENTORY.md)).

## Related docs

- [packages/README.md](../../packages/README.md)
- [docs/DESIGN.md](../../../DESIGN.md)

## Table of contents

1. [Overview](#overview)
2. [Annotated tree](#annotated-tree)
3. [Folder guide (L0)](#folder-guide-l0)
4. [Key files (L1)](#key-files-l1)
5. [Core file guide](#core-file-guide)

## Overview

- Storybook 8 + Vite; stories live alongside components in `packages/ui` (`*.stories.tsx`).
- This app configures Storybook to consume `@repo/ui` and theme CSS.

## Annotated tree

```text
apps/storybook/
├── .storybook/
│   ├── main.cjs
│   └── preview.tsx
└── package.json
```

## Folder guide (L0)

| Path | Purpose | Start here |
| ---- | ------- | ---------- |
| `.storybook/` | Storybook config | `main.cjs` |
| `packages/ui/` | Actual stories and components | `src/components/*.stories.tsx` |

## Key files (L1)

- **`.storybook/main.cjs`** — Story globs, framework (`@storybook/react-vite`).
- **`.storybook/preview.tsx`** — Global decorators, theme CSS imports.
- **Root script** — `bun run storybook:dev`.

## Core file guide

**Core guide coverage: 0 files**

_last verified: 2026-12-22_