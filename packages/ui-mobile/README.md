# @repo/ui-mobile

Native presentational primitives for Expo apps. **React Native Reusables** (Uniwind) + hand-ports for web parity with [`@repo/ui`](../ui).

## Layout

| Path | Purpose |
|------|---------|
| `src/components/ui/` | RNR primitives (CLI-owned) |
| `src/components/` | Hand-ports (chart, sidebar, chat, …) |
| `src/features/` | Stitch MCP screen exports (not committed by default) |

## Commands

```bash
bun run theme:build
bun run --filter=@repo/ui-mobile typecheck
```

Add/update RNR primitives from `apps/mobile`:

```bash
cd apps/mobile
bunx @react-native-reusables/cli@latest add button --yes --styling-library uniwind \
  -p ../../packages/ui-mobile/src/components/ui
```

## Parity matrix (`@repo/ui` → mobile)

| Web component | Mobile |
|---------------|--------|
| accordion … toggle-group (RNR set) | `src/components/ui/*` via RNR CLI |
| sheet, drawer | **Target:** `@gorhom/bottom-sheet` v5 wrappers in `sheet.tsx`, `drawer.tsx`. **Current (legacy):** Dialog-based re-exports until migration — do not use for new bottom-anchored UX |
| scroll-area, table, pagination, breadcrumb | Hand-port |
| chart | `SimpleBarChart` + `ChartContainer` |
| combobox, command | Hand-port lists |
| sonner | `toast()` + `Toaster` (Alert-backed) |
| sidebar | Sheet menu composition |
| calendar | Text date field (swap DateTimePicker in apps) |
| carousel | Horizontal `ScrollView` |
| slider, input-otp, resizable | Hand-port |
| native-select | Re-exports `Select` |
| direction | `DirectionProvider` |
| field, input-group, button-group, item, kbd, empty, spinner | Hand-port |
| `Button.loading` | `loading` prop + `Spinner` overlay |
| Safe-area screens | `SafeAreaView` per screen (except splash) |
| message, bubble, attachment, message-scroller, marker | Hand-port (chat UI) |

## Stitch

Export to `packages/ui-mobile/src/features/<name>/` — see [stitch/mobile/DESIGN.md](../../stitch/mobile/DESIGN.md).

## Theme fonts

Call `useThemeFonts()` in the app root layout (see `apps/mobile/app/_layout.tsx`). It reads `themePreset.fonts.nativeFontLoader` from `@repo/theme` after `theme:build`.

## Risks

- Run `bun run theme:build` before mobile Storybook/Expo so `@repo/theme/dist/theme-mobile.css` exists.
- Metro must include the monorepo root (`watchFolders`) — see [docs/manual/09-mobile-app-scaffold.md](../../docs/manual/09-mobile-app-scaffold.md).
