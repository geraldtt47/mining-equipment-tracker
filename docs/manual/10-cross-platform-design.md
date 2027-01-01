# 10 — Cross-Platform Design Synergy

## Goal

Products like Cursor feel cohesive across mobile, web, and desktop. Achieve this with **one theme package**, **parallel component names**, and **platform-appropriate implementations** — not one shared React tree.

## The three-layer model

```mermaid
flowchart TB
  subgraph layer1 [Layer 1 Identity]
    Theme["@repo/theme tokens + brand"]
  end

  subgraph layer2 [Layer 2 Primitives]
    UI["@repo/ui DOM"]
    UIM["@repo/ui-mobile RN"]
  end

  subgraph layer3 [Layer 3 Products]
    Web[dashboard marketing]
    Desk[desktop Tauri]
    Mob[mobile Expo]
  end

  Theme --> UI
  Theme --> UIM
  UI --> Web
  UI --> Desk
  UIM --> Mob
```

| Layer      | Package            | Same across platforms                                              |
| ---------- | ------------------ | ------------------------------------------------------------------ |
| Tokens     | `@repo/theme`      | Color names, fonts, radius, spacing scale                          |
| Primitives | `ui` + `ui-mobile` | Component **API** (Button, Card, Sheet) — different implementation |

**Sheet implementation:** web/desktop use Radix **`Sheet`** in `@repo/ui`. Mobile uses **`@gorhom/bottom-sheet` v5** wrapped in `@repo/ui-mobile` (not the legacy Dialog-based export). Centered modals stay **`Dialog`** / **`AlertDialog`** on both stacks where applicable.
| Screens | `apps/*` | Layout differs; uses same headless hooks |

## Platform mapping

| Concern         | Web                 | Desktop (Tauri) | Mobile                  |
| --------------- | ------------------- | --------------- | ----------------------- |
| UI package      | `@repo/ui`          | `@repo/ui`      | `@repo/ui-mobile`       |
| Styling         | Tailwind + CSS vars | Same as web     | Uniwind + JSON tokens   |
| Storybook       | `apps/storybook`    | Same catalog    | `apps/storybook-native` |
| Stitch viewport | 1280px              | Reuse web       | 390px                   |
| Navigation      | React Router        | Same            | Expo Router             |

## Desktop is not a third design system

Tauri wraps your Vite dashboard. Design once in Stitch at desktop width → export to `@repo/ui` → Tauri loads the same bundle.

**Client rules:** desktop follows `vite-client-*` Cursor rules (same as `apps/web`). No separate desktop rule set. **Guided tours:** same web bundle — see [18-web-guided-tours.md](./18-web-guided-tours.md).

## Feedback primitive parity

| Primitive                 | `@repo/ui` (web/desktop)   | `@repo/ui-mobile`                                                  |
| ------------------------- | -------------------------- | ------------------------------------------------------------------ |
| `Skeleton`                | `components/skeleton`      | `components/ui/skeleton`                                           |
| `Spinner`                 | `components/spinner`       | `components/spinner`                                               |
| `Button.loading`          | `components/button`        | `components/ui/button`                                             |
| `Sheet` (bottom-anchored) | `components/sheet` (Radix) | `@gorhom/bottom-sheet` via `components/sheet` (target; see README) |
| Safe-area screens         | N/A                        | `SafeAreaView` per screen (except splash)                          |

Tokens only in `@repo/theme` — not React components.

Only add desktop-specific stories for:

- Custom title bar
- System tray
- Native file dialogs

## Switching themes (Lyra → Nova → Luma)

```bash
bun run theme:set -- luma
bun run theme:build
```

All apps pick up changes on next build:

- Web/desktop/Storybook: `vars.css`, `fonts.css`, `tailwind-theme.css` via `@repo/ui/globals.css`
- Mobile: `theme-mobile.css` + `useThemeFonts()` from `@repo/ui-mobile`
- Storybook: restart dev server
- Stitch: refresh light/dark tables in [stitch/mobile/DESIGN.md](../../stitch/mobile/DESIGN.md); update hub [docs/DESIGN.md](../DESIGN.md) preset if changed; re-sync design system in Stitch

Shadcn preset source: [ui.shadcn.com/create](https://ui.shadcn.com/create)

## Logos and brand

Centralize in `packages/theme/brand/`:

| File            | Use                             |
| --------------- | ------------------------------- |
| `logo-full.svg` | Marketing header                |
| `logo-mark.svg` | App icon, favicon               |
| `BRAND.md`      | Rules for Photoshop/Illustrator |

Export app icons:

```bash
# After placing logo-mark.svg
bun run brand:icons   # generates mobile + desktop icon sizes
```

## Headless hooks unify behavior

Domain logic is identical:

```typescript
// Same hook, different skin
import { useHeadlessRoadmap } from "@repo/feedback/headless"
// Web: @repo/ui Card
// Mobile: @repo/ui-mobile Card
```

## Visual consistency checklist

- [ ] Same primary color token on all platforms
- [ ] Same font families (web font files + mobile bundled woff)
- [ ] Same border radius preset (Lyra = 0)
- [ ] Component names match (`Button`, not `MobileButton`)
- [ ] Dark mode uses same semantic token names
- [ ] Storybook + Storybook Native both show light/dark

## Anti-patterns

| Don't                               | Do instead                            |
| ----------------------------------- | ------------------------------------- |
| Design desktop separately in Stitch | Reuse web layouts in Tauri            |
| Hardcode hex in app screens         | Use theme tokens                      |
| Put business logic in `apps/mobile` | `packages/<product>-core/headless`    |
| Skip mobile stories                 | Story required before app integration |
| Mix `packages/ui` in mobile         | Strict `ui-mobile` only               |

## Employer narrative

> "One preset-driven theme compiles to CSS and native JSON; Shadcn on web/desktop, Uniwind on mobile; Storybook catalogs both; Stitch feeds the primitive layer with a story gate before shipping."

Parity matrix: [packages/ui-mobile/README.md](../../packages/ui-mobile/README.md).
