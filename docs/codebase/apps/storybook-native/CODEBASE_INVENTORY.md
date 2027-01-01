# Storybook Native (`apps/storybook-native`) — codebase inventory

**Audience:** Developers cataloging `@repo/ui-mobile` on Expo.

**Covers:** `@repo/storybook-native` workspace.

**Excludes:** Mobile product app ([mobile/CODEBASE_INVENTORY.md](../mobile/CODEBASE_INVENTORY.md)).

## Related docs

- [packages/README.md](../../packages/README.md)
- [stitch/mobile/DESIGN.md](../../../../stitch/mobile/DESIGN.md)

## Table of contents

1. [Overview](#overview)
2. [Annotated tree](#annotated-tree)
3. [Folder guide (L0)](#folder-guide-l0)
4. [Key files (L1)](#key-files-l1)
5. [Core file guide](#core-file-guide)

## Overview

- Expo-based Storybook for React Native components in `packages/ui-mobile`.
- Run via `bun run storybook-native:dev`.

## Annotated tree

```text
apps/storybook-native/
├── app/ or storybook config   # Expo Storybook entry (see package.json scripts)
└── package.json

packages/ui-mobile/
└── src/**/*.stories.tsx
```

## Folder guide (L0)

| Path | Purpose | Start here |
| ---- | ------- | ---------- |
| `apps/storybook-native/` | Native Storybook host app | `package.json` scripts |
| `packages/ui-mobile/` | Component + story source | `src/components/` |

## Key files (L1)

- **`apps/storybook-native/package.json`** — Dev command and Expo Storybook deps.
- **Stories** — Co-located under `packages/ui-mobile` per component.

## Core file guide

**Core guide coverage: 0 files**

_last verified: 2026-12-22_