# 05 — Theme, Brand & Design Assets

## Purpose of `@repo/theme`

Single source of truth for visual language across:

- Web dashboard (`apps/dashboard`)
- Marketing (`apps/marketing`)
- Desktop Tauri (`apps/desktop`) — same tokens as web
- Mobile Expo (`apps/mobile`) — compiled JSON for Uniwind
- MCP / mail templates — shared colors and fonts

## Shadcn presets (switchable)

Presets from [ui.shadcn.com/create](https://ui.shadcn.com/create):

| Preset | Character |
|--------|-----------|
| **vega** | Classic shadcn look (**ConMon default**) |
| **lyra** | Boxy, sharp |
| **nova** | Compact spacing |
| **maia** | Soft and rounded |
| **mira** | Dense interfaces |
| **luma** | Soft, generous spacing |
| **sera** | Editorial typography |
| **rhea** | Compact Luma variant |

Full catalog and extraction workflow: [packages/theme/README.md](../../packages/theme/README.md).

### Switch theme ecosystem-wide (implemented)

```bash
# Compile whatever is in src/active-preset.json (ConMon default: vega)
bun run theme:build

# Switch + compile
bun run theme:set -- vega
bun run theme:set -- nova
bun run theme:set -- maia
bun run theme:set -- mira
bun run theme:set -- luma
bun run theme:set -- sera
bun run theme:set -- rhea
bun run theme:set -- lyra
```

This regenerates (gitignored under `packages/theme/dist/`):

- `packages/theme/dist/vars.css` — colors, radius, font CSS variables (`:root` / `.dark`)
- `packages/theme/dist/fonts.css` — web Fontsource `@import` from active preset
- `packages/theme/dist/tailwind-theme.css` — Tailwind `@theme` font + radius scale
- `packages/theme/dist/theme-mobile.css` — Uniwind tokens for mobile
- `packages/theme/dist/tokens-mobile.json` — mobile JSON + native font metadata
- `packages/theme/dist/brand-tokens.json` — design tool export

**Canonical reference:** [packages/theme/README.md](../../packages/theme/README.md).

Web apps import theme via `@repo/ui/globals.css` (not raw `vars.css` alone). Mobile uses `@repo/ui-mobile/global.css` plus `useThemeFonts()` for native font files.

### Package layout

```text
packages/theme/
├── src/types/
│   ├── theme-preset.ts
│   └── font-stack.ts
├── src/fonts/
│   ├── system-mono.ts
│   ├── stacks/outfit.ts
│   └── index.ts           # fontStacks registry
├── src/presets/
│   ├── lyra.ts
│   ├── vega.ts
│   ├── nova.ts
│   ├── maia.ts
│   ├── mira.ts
│   ├── luma.ts
│   ├── sera.ts
│   └── rhea.ts
├── src/active-preset.json   # { "preset": "vega" }
├── src/index.ts             # resolveThemePreset()
├── scripts/
│   └── compile-theme.ts     # build + `set <name>`
└── dist/                    # generated — do not commit
```

## BRAND.md (per project)

Copy `templates/BRAND.md.template` to `docs/BRAND.md`. Use for Photoshop / Illustrator / Stitch.

Include:

- Logo files and clear space rules
- Primary / secondary / accent hex values (from theme compile)
- Font families and weights
- Icon style (lucide, outlined, etc.)
- Photography / illustration tone (if any)

### Export for design tools

After `theme:build`, import `packages/theme/dist/brand-tokens.json` into:

- Illustrator variables
- Photoshop styles (manual map from BRAND.md)
- **Mobile Stitch:** refresh `STITCH_SPEC_SYNC` block in [stitch/mobile/DESIGN.md](../../stitch/mobile/DESIGN.md) per [docs/stitch/DESIGN-FORMAT.md](../stitch/DESIGN-FORMAT.md) (YAML + spec sections; appendix for screens)

## DESIGN.md (per project)

Copy `template-kit/templates/DESIGN.md.template` → `docs/DESIGN.md` as a **thin hub** (preset, Stitch project ID, platform links).

**Mobile (390px):** all token values, screens, and testIDs live in [stitch/mobile/DESIGN.md](../../stitch/mobile/DESIGN.md) — not duplicated in the hub. Web MCP may use `brand-tokens.json` or hub token names; keep semantic names aligned (`primary`, `background`, not random hex).

## Tailwind consumption

**Web / desktop / marketing** (`tailwind.config.js`):

```javascript
const { themePreset } = require("@repo/theme");
// Map hsl(var(--primary)) etc.
```

**Mobile** (`apps/mobile/tailwind.config.js`):

```javascript
const tokens = require("@repo/theme/dist/tokens-mobile.json");
```

**Import CSS once** in app entry (web/desktop/Storybook):

```typescript
import "@repo/ui/globals.css";
```

That pulls `@repo/theme/fonts.css`, `vars.css`, and `tailwind-theme.css`. Do not duplicate font or radius tokens in app CSS.

## Logos across platforms

| Asset | Location | Used by |
|-------|----------|---------|
| `logo.svg` | `packages/theme/brand/logos/` | Web, marketing |
| `logo-mark.svg` | same | Favicon, app icon source |
| `icon.png` | `apps/mobile/assets/` | Expo (export from SVG) |
| `icon.icns` / `.ico` | `apps/desktop/` | Tauri |

**Workflow:** Design logo in Illustrator → export SVG to `brand/logos/` → run icon generator for mobile/desktop.

## Dark mode

Theme compile outputs both `:root` and `.dark` CSS blocks. Storybook and apps use `next-themes` or equivalent toggling `class="dark"` on `<html>`.

## Lyra enforcement (cursor rules)

- `--radius: 0` unless product explicitly overrides
- `font-mono` for metrics and data tables
- No mixing raw hex in components — use token classes
