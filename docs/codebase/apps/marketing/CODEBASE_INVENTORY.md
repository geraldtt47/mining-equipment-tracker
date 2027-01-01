# Marketing (`apps/marketing`) — codebase inventory

**Audience:** Developers changing the public Next.js landing site (split deploy from app).

**Covers:** `@repo/marketing` workspace.

**Excludes:** Authenticated product app ([web/CODEBASE_INVENTORY.md](../web/CODEBASE_INVENTORY.md)).

## Related docs

- [docs/product/deployment.md](../../../product/deployment.md) — DNS and hosts
- [nextjs-marketing.mdc](../../../../.cursor/rules/nextjs-marketing.mdc)

## Table of contents

1. [Overview](#overview)
2. [Annotated tree](#annotated-tree)
3. [Folder guide (L0)](#folder-guide-l0)
4. [Key files (L1)](#key-files-l1)
5. [Core file guide](#core-file-guide)

## Overview

- Next.js App Router marketing surface; imports `@repo/ui` for landing primitives.
- Content and sections under `src/components/landing/` and `src/content/`.
- Links to product app URL via `src/lib/product-app-url.ts`.

## Annotated tree

```text
apps/marketing/
├── app/
│   └── layout.tsx
├── src/
│   ├── components/landing/
│   ├── content/landing.ts
│   ├── lib/
│   └── styles/
└── package.json
```

## Folder guide (L0)

| Path | Purpose | Start here |
| ---- | ------- | ---------- |
| `app/` | Next.js app router root | `layout.tsx` |
| `src/components/landing/` | Marketing sections | `top-nav.tsx`, `footer-section.tsx` |
| `src/content/landing.ts` | Copy and structured content | Edit text/structure |
| `src/lib/` | App URL helpers, assets | `product-app-url.ts` |

## Key files (L1)

- **`app/layout.tsx`** — Root HTML shell, fonts, global styles.
- **`src/content/landing.ts`** — Central landing copy (avoid scattering strings).
- **`src/lib/product-app-url.ts`** — Builds link to `app.conmon.*` from env.

## Core file guide

**Core guide coverage: 0 files** (presentation/marketing; no shared control plane beyond Next entry).

_last verified: 2026-12-22_