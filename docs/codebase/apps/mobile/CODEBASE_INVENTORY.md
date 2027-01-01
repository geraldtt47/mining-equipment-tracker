# Mobile (`apps/mobile`) — codebase inventory

**Audience:** Developers working on the Expo / React Native shell (Phase 7+).

**Covers:** `@repo/mobile` workspace.

**Excludes:** Native capability modules not yet scaffolded beyond starter screens; web-only PowerSync (see [web/CODEBASE_INVENTORY.md](../web/CODEBASE_INVENTORY.md)).

## Related docs

- [docs/manual/09-mobile-app-scaffold.md](../../../manual/09-mobile-app-scaffold.md)
- [mobile-expo-dev.mdc](../../../../.cursor/rules/mobile-expo-dev.mdc)
- [packages/README.md](../../packages/README.md) — `@repo/ui-mobile`

## Table of contents

1. [Overview](#overview)
2. [Annotated tree](#annotated-tree)
3. [Folder guide (L0)](#folder-guide-l0)
4. [Key files (L1)](#key-files-l1)
5. [Core file guide](#core-file-guide)

## Overview

- Expo Router file-based routes under `app/`.
- Uses `@repo/ui-mobile`, `@repo/theme`, `@repo/domain-hierarchy`, `@repo/domain-users`, `@repo/shared`.
- Must not import `@repo/ui` (DOM) or `@repo/database`.
- `setHeadlessConfig` when `EXPO_PUBLIC_API_URL` is set (mirror web).

## Annotated tree

```text
apps/mobile/
├── app/
│   ├── _layout.tsx
│   ├── index.tsx
│   └── home.tsx
├── lib/
│   └── query-provider.tsx
├── components/          # App-level RN components (as added)
├── app.config.js
└── global.css
```

## Folder guide (L0)

| Path | Purpose | Start here |
| ---- | ------- | ---------- |
| `app/` | Expo Router screens and layouts | `_layout.tsx` |
| `lib/` | App adapters (query, env) | `query-provider.tsx` |
| `components/` | Mobile-only composition | As features land |
| `scripts/` | Android release/device helpers | `run-android-device.mjs` |

## Key files (L1)

- **`app.config.js`** — Bundle id, scheme, Expo plugins.
- **`app/_layout.tsx`** — Root providers and `Stack` navigator.
- **`lib/query-provider.tsx`** — TanStack Query wrapper from `@repo/shared/query`.
- **`global.css`** — Uniwind entry styles.

## Core file guide

**Core guide coverage: 4 files**

### `app/_layout.tsx`

- **Role** — Root layout: fonts, gesture handler, safe area, query provider, Expo `Stack`.
- **Entry points (L3)** — Default export `RootLayout`; `setHeadlessConfig` when API URL present.
- **Change guide** — Global native providers (e.g. bottom sheet modal) → add here inside `GestureHandlerRootView`.

### `app/index.tsx`

- **Role** — Entry route (initial navigation target).
- **Change guide** — Default mobile landing → this route or redirects to `home.tsx`.

### `app/home.tsx`

- **Role** — Starter home screen scaffold.
- **Change guide** — Replace with role-based shell when mobile MVP phases start.

### `lib/query-provider.tsx`

- **Role** — Reuses shared React Query client configuration.
- **Change guide** — Cross-app query defaults → prefer editing `@repo/shared/query`.

_last verified: 2026-12-22_