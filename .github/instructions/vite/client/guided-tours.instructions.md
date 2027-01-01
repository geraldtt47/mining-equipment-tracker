---
name: Vite guided tours
description: React Joyride guided tours for dashboard web and Tauri
applyTo: apps/web/**
---

# Guided tours (React Joyride)

**Full playbook:** [docs/manual/18-web-guided-tours.md](../../../docs/manual/18-web-guided-tours.md) · [Joyride docs](https://react-joyride.com/docs/getting-started)

(Cursor mirror: `.cursor/rules/vite-client-guided-tours.mdc`)

## Scope

- **Use:** authenticated dashboard UI in `apps/web` and Tauri (same bundle).
- **Do not use:** marketing/landing routes, `@repo/ui` primitives package, or `apps/mobile` (DOM-only library).

## Dependency and placement

- Install `react-joyride` in **`apps/web` only** — not in `@repo/ui`.
- Colocate tour code under `apps/web/src/lib/guided-tours/` (provider, persistence, per-`tourId` steps).
- Mount the provider in `app-shell.tsx` (or authenticated route layout) so header chrome can be targeted.

## Implementation defaults (v3)

- Prefer **`useJoyride`** + `on('tour:end')` / `onEvent` for completion persistence — not legacy `callback` / `getHelpers`.
- Set **`continuous: true`** and expose Skip for multi-step tours.
- Target elements with **`data-tour="<kebab-id>"`** (e.g. `app-sidebar`, `site-switcher`, `sync-status`) — not brittle CSS classes.

```tsx
<SyncStatusBadge data-tour="sync-status" />
```

## Loading, modals, theme

- Start tours only when spotlight targets are mounted (not skeleton-only pages) — see Vite client UI instructions / manual 11.
- Pause or do not auto-start while a Radix `Dialog` / `Sheet` is open.
- Style tooltip `options` / `styles` from **`@repo/theme` CSS variables** — no raw hex.
- Step titles: Title Case; body copy: sentence case.

## Persistence and tests

- MVP: `localStorage` key `guided-tour:<tourId>:v<version>` (optional role suffix).
- E2E/CI: honor `VITE_DISABLE_GUIDED_TOURS=true` or `import.meta.env.MODE === "test"`.

## Product

- Clarify tour steps and audience with stakeholders before shipping; link flows in `docs/product/project-user-flows.md`.
