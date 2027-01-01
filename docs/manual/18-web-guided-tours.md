# 18 — Web guided tours (React Joyride)

## Goal

**Guided tours** explain dense dashboard UI on first visit, after a role change, or when shipping a major feature. Use them for authenticated product surfaces (`apps/web`, Tauri desktop — same bundle). Do **not** use them for marketing landing pages, one-off modals that already teach the task, or React Native mobile (DOM-only library).

Official docs: [React Joyride — getting started](https://react-joyride.com/docs/getting-started)

## When to use / when to skip

| Use tours                                              | Skip tours                                                 |
| ------------------------------------------------------ | ---------------------------------------------------------- |
| Sidebar nav, site switcher, sync badge, table toolbars | Public auth/landing routes                                 |
| Role-specific first-run (e.g. Artisan offline sync)    | `Dialog` / `AlertDialog` that already explain the action   |
| Multi-step flows across shell chrome + page content    | `apps/mobile` (plan a separate mobile onboarding approach) |

## Install (implementation task)

Add the dependency in the **web app only** — apps stay presentation-only; do not wrap Joyride in `@repo/ui`.

```bash
cd apps/web && bun add react-joyride
```

Prefer **v3 APIs**: `useJoyride` hook, `onEvent` (not legacy `callback` / `getHelpers`). See Joyride migration docs if upgrading from older examples.

## API choice

| Approach                    | When                                                                                                                  |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| **`useJoyride`** (default)  | App-wide or multi-route tours; subscribe with `on('tour:end')`; call `controls.start()` from help menu or first login |
| **`<Joyride />` component** | Isolated demos, Storybook spikes, or controlled `stepIndex` in one screen                                             |

```tsx
import { useEffect } from "react"
import { useJoyride } from "react-joyride"

const steps = [
  {
    target: '[data-tour="app-sidebar"]',
    title: "Navigation",
    content: "Jump between sites and assignments from here.",
  },
  {
    target: '[data-tour="sync-status"]',
    title: "Sync Status",
    content: "Watch offline sync health before you head underground.",
  },
]

export function GuidedTourSlot() {
  const { controls, on, Tour } = useJoyride({
    continuous: true,
    steps,
    showProgress: true,
  })

  useEffect(
    () => on("tour:end", () => markTourComplete("artisan-shell-v1")),
    [on]
  )

  return Tour
}
```

## File layout (convention)

When implementing, colocate tour code under `apps/web/src/lib/guided-tours/`:

| File                       | Role                                            |
| -------------------------- | ----------------------------------------------- |
| `types.ts`                 | `TourId`, step metadata, role guards            |
| `persistence.ts`           | `localStorage` read/write, version bump         |
| `theme-options.ts`         | Joyride `options` / `styles` from CSS variables |
| `guided-tour-provider.tsx` | Chooses active tour, renders `{Tour}`           |
| `tours/<tourId>.ts`        | Step arrays per feature/role                    |
| `index.ts`                 | Public exports                                  |

Mount the provider in [`apps/web/src/layouts/app-shell.tsx`](../../apps/web/src/layouts/app-shell.tsx) (authenticated shell) so tours can target header chrome and `Outlet` content. Keep route-only tours lazy if steps exist on a single page.

## Step targets

Prefer stable **`data-tour="<kebab-id>"`** attributes on spotlight targets — not refactor-prone class names.

| Example id      | Typical element                                                                     |
| --------------- | ----------------------------------------------------------------------------------- |
| `app-sidebar`   | [`app-sidebar.tsx`](../../apps/web/src/components/app-sidebar.tsx) root             |
| `site-switcher` | [`site-switcher.tsx`](../../apps/web/src/components/site-switcher.tsx)              |
| `sync-status`   | [`sync-status-badge.tsx`](../../apps/web/src/components/sync/sync-status-badge.tsx) |

Rules:

- Add `data-tour` on the smallest element that should receive the spotlight (often the interactive control, not the whole page).
- Avoid duplicate ids in the DOM when mobile sidebar duplicates nav (use one canonical target or `disableScrolling` / route-specific tours).

## Lifecycle and async UI

Targets that appear after TanStack Query must not break the tour:

- Use step `before` hooks and Joyride `targetWaitTimeout` while data loads.
- Do **not** start a tour while the page shows skeletons only ([11 — Loading and feedback](./11-loading-and-feedback-states.md)) — wait for `!isLoading` or scope the tour to chrome that is always mounted.
- On `EVENTS.TARGET_NOT_FOUND`, handle in `onEvent`: skip step, pause, or end tour (controlled mode).
- Pause or cancel the tour when a Radix `Dialog` / `Sheet` opens so focus traps do not fight Joyride.

## Theming

Map tooltip chrome to **`@repo/theme` semantic tokens** — no raw hex in `apps/web` ([05-theme-and-brand.md](./05-theme-and-brand.md), [`.cursor/rules/theme-tokens.mdc`](../../.cursor/rules/theme-tokens.mdc)).

- Read computed CSS variables (e.g. `hsl(var(--popover))`, `hsl(var(--popover-foreground))`, `hsl(var(--primary))`) in `theme-options.ts` or pass via Joyride `options` / `styles`.
- Recompute or duplicate options when the user toggles light/dark (`ThemeProvider` in [`main.tsx`](../../apps/web/src/main.tsx)).
- Set `z-index` above the sidebar; keep below open modals (Radix dialog layer).

## Copy

- Step **titles** and button labels: **Title Case** (`Next`, `Skip Tour`).
- **Body** text: **sentence case**.
- See [`.cursor/rules/ui-copy-capitalization.mdc`](../../.cursor/rules/ui-copy-capitalization.mdc).

When [12 — Internationalization](./12-internationalization.md) is active, store tour strings in the same key namespace as other UI copy.

## Accessibility and UX

- Prefer `continuous: true` with an explicit **Skip** control (`buttons` / `closeButtonAction`).
- Do not set `disableFocusTrap: true` unless Joyride and a product requirement block each other — document the exception.
- `blockTargetInteraction: false` (default) lets users try the control under the spotlight when appropriate; use `true` for read-only explanations.
- Do not run tours automatically on every visit — gate with persistence (below) and optional “Show tour again” in settings/help.

## Persistence

**MVP:** browser `localStorage`

- Key pattern: `guided-tour:<tourId>:v<version>` (bump `version` when steps change materially).
- Optional suffix: `:<appRole>` when the same user sees different nav (Admin vs Artisan).
- **Future:** server-side “dismissed tours” in product core — not required for first ship.

Reset path: settings/help action clears keys for the current user; document in product flows when added.

## Testing

- Disable tours in automated tests: `import.meta.env.MODE === "test"` or `VITE_DISABLE_GUIDED_TOURS=true`.
- `data-tour` doubles as a stable Playwright selector when tours are off ([`.cursor/rules/testing-e2e.mdc`](../../.cursor/rules/testing-e2e.mdc)).
- Do not assert Joyride tooltip copy in E2E unless you run a dedicated “onboarding” suite with tours forced on.

## Product process

Before adding a tour:

1. Run **`/grill-me`** on steps, audience (role), and trigger (first login vs opt-in).
2. Link the flow in [project-user-flows.md](../product/project-user-flows.md).
3. If the tour introduces a new screen, note it in [screen-inventory.md](../product/design/screen-inventory.md).

## Checklist

- [ ] Dependency only in `apps/web` (not `@repo/ui`)
- [ ] Targets use `data-tour` ids
- [ ] Tour waits for real UI, not skeleton-only views
- [ ] Theme tokens drive tooltip colors in light and dark
- [ ] Completion persisted with versioned key
- [ ] Tours disabled in default E2E runs
- [ ] No tour on marketing/landing routes

## Related

- [10-cross-platform-design.md](./10-cross-platform-design.md) — desktop reuses web
- [11-loading-and-feedback-states.md](./11-loading-and-feedback-states.md) — skeleton gating
- [12-internationalization.md](./12-internationalization.md) — tour strings
- `.cursor/rules/vite-client-guided-tours.mdc`
- `.cursor/rules/vite-client-ui.mdc`
