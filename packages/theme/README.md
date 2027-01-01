# @repo/theme

Single source of truth for **colors**, **radius**, **typography**, and **web font loading** across web, desktop (Tauri), Storybook, and mobile (Uniwind + native fonts).

## ShadCN presets (8)

Official visual presets from [ui.shadcn.com/create](https://ui.shadcn.com/create). Each preset is a standalone file under `src/presets/` (colors + radius). Typography comes from `src/fonts/` via `fontStacks`.

| Preset | Character | Font |
|--------|-----------|------|
| **vega** | Classic shadcn look (**ConMon default**) | Outfit |
| **lyra** | Boxy, sharp | Outfit |
| **nova** | Compact spacing | Outfit |
| **maia** | Soft and rounded | Outfit |
| **mira** | Dense interfaces | Outfit |
| **luma** | Soft, generous spacing | Outfit |
| **sera** | Editorial / typography-first | Outfit |
| **rhea** | Compact Luma variant | Outfit |

`@repo/theme` stores **design tokens only** (colors, radius, fonts). Component geometry (e.g. `radix-vega` in `packages/ui/components.json`) is separate and not switched by `theme:set`.

## How it works

```text
src/presets/<preset>.ts   →   scripts/compile-theme.ts   →   dist/
     (colors + radius)              theme:build                 vars.css
src/fonts/ (fontStacks)                                          fonts.css
                                                              tailwind-theme.css
                                                              theme-mobile.css
                                                              tokens-mobile.json
                                                              brand-tokens.json
```

1. Edit colors/radius in `src/presets/`, or swap typography via `fontStacks` in a preset file.
2. Compile:

```bash
bun run theme:build
```

3. Switch the active preset and compile in one step:

```bash
bun run theme:set -- vega
# lyra | vega | nova | maia | mira | luma | sera | rhea
```

4. Commit **preset source** changes only. `dist/` is generated at build time (not committed).

Turbo runs `@repo/theme#build` before app `dev` and `build` tasks.

## Compiled artifacts (`dist/`)

| File | Consumers |
|------|-----------|
| `vars.css` | Semantic CSS variables (`:root` / `.dark`): colors, `--radius`, `--font-*` |
| `fonts.css` | Web font files (`@import` Fontsource from preset) |
| `tailwind-theme.css` | Tailwind `@theme`: font families + radius scale |
| `theme-mobile.css` | Uniwind (`@repo/ui-mobile/global.css`) |
| `tokens-mobile.json` | Mobile tooling / design sync |
| `brand-tokens.json` | Stitch, Illustrator, BRAND.md; `bun run prototype:sync-tokens` copies dist into `prototype/_shared/` |
| `index.js` | `themePreset` for runtime (e.g. native font loader) |

## How apps consume theme

| Platform | Import path |
|----------|-------------|
| Web / Storybook / desktop | `@repo/ui/globals.css` → pulls `@repo/theme/fonts.css`, `vars.css`, `tailwind-theme.css` |
| Mobile / storybook-native | `apps/*/global.css` → `@repo/ui-mobile/global.css` → `theme-mobile.css` |
| Native font files | `useThemeFonts()` from `@repo/ui-mobile/hooks/use-theme-fonts` (driven by `fonts.nativeFontLoader` on preset) |

**Do not** hardcode hex colors, radius, or font families in `apps/*`. **Do not** add Fontsource imports outside `@repo/theme`.

## Adding or refreshing a preset

Use a **sandbox** (temp Vite project or dedicated branch) — not `apps/web` or `packages/ui` directly — so component files are not reinstalled.

### 1. Initialize sandbox (once)

```bash
bunx --bun shadcn@latest init -t vite --no-monorepo -b radix -p lyra -n theme-sandbox -y
```

### 2. Apply theme + fonts only

Use `--only=theme,font` (PowerShell: quote the flag so the comma is preserved). **Never** use full preset apply on the monorepo — it reinstalls UI components.

Reference commands (preset codes from ui.shadcn.com/create):

| Preset | Command |
|--------|---------|
| Vega | `bunx --bun shadcn@latest apply --preset bIkf0uO '--only=theme,font' -y` |
| Nova | `bunx --bun shadcn@latest apply --preset b288 '--only=theme,font' -y` |
| Maia | `bunx --bun shadcn@latest apply --preset bbVJzge '--only=theme,font' -y` |
| Lyra | `bunx --bun shadcn@latest apply --preset buFyySu '--only=theme,font' -y` |
| Mira | `bunx --bun shadcn@latest apply --preset b1D0dxFA '--only=theme,font' -y` |
| Luma | `bunx --bun shadcn@latest apply --preset b1VlIw1Q '--only=theme,font' -y` |
| Sera | `bunx --bun shadcn@latest apply --preset b1oVxung '--only=theme,font' -y` |
| Rhea | `bunx --bun shadcn@latest apply --preset b27GctZw '--only=theme,font' -y` |

Named presets also work: `bunx --bun shadcn@latest apply vega '--only=theme,font' -y`.

### 3. Transcribe into TypeScript

Copy `src/index.css` from the sandbox, then either:

- Run `bun run ./scripts/generate-preset-from-css.ts` after placing CSS files in `scripts/.preset-css/<name>.css`, or
- Manually update `src/presets/<name>.ts` from `:root` / `.dark` variables (fonts default to `fontStacks.outfit` in generated files).

### 4. Register and verify

1. Add the name to `ThemePresetName` in `src/types/theme-preset.ts`.
2. Register in `src/presets/index.ts`.
3. Add `@fontsource-variable/*` to `package.json` if new fonts appear.
4. Extend `use-theme-fonts.ts` + `@expo-google-fonts/*` in `@repo/ui-mobile` for new native loaders.
5. `bun run theme:build` and spot-check `dist/vars.css` + `dist/fonts.css`.

## Adding a font stack

1. Create `src/fonts/stacks/<name>.ts` using `systemMono` from `src/fonts/system-mono.ts`.
2. Register in `src/fonts/index.ts` (`fontStacks` registry).
3. Point any preset at it: `fonts: fontStacks.inter` (example).
4. Add `@fontsource-variable/<name>` to `package.json` and extend `use-theme-fonts.ts` in `@repo/ui-mobile`.

## Package layout

```text
packages/theme/
├── src/types/           # ThemePreset, FontStack, NativeFontLoader
├── src/fonts/
│   ├── system-mono.ts
│   ├── stacks/outfit.ts
│   └── index.ts         # fontStacks registry
├── src/presets/         # lyra | vega | nova | maia | mira | luma | sera | rhea
├── src/active-preset.json
├── scripts/
│   ├── compile-theme.ts
│   └── generate-preset-from-css.ts
└── dist/                # generated — run theme:build
```

See also [docs/manual/05-theme-and-brand.md](../../docs/manual/05-theme-and-brand.md).
