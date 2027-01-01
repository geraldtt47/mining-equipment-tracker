# 09 — Design system & Stitch

## Definition

The design pipeline flows **tokens → components → catalogs → apps** across **web, desktop (Tauri), and mobile (Expo + Uniwind)**. Lock `@repo/theme` before Stitch so web and mobile do not drift (e.g. blue primary on web, zinc on mobile).

## Cross-platform pipeline

```mermaid
flowchart TB
  Theme["@repo/theme\ntheme:build / theme:set"]
  subgraph primitives [Layer 2]
    UI["@repo/ui DOM"]
    UIM["@repo/ui-mobile Uniwind"]
  end
  subgraph catalogs [Catalogs]
    SB[apps/storybook]
    SBN[apps/storybook-native]
  end
  subgraph apps [Apps]
    Web[dashboard marketing web]
    Desk[desktop Tauri]
    Mob[mobile Expo]
  end
  HubMD["docs/DESIGN.md hub"]
  MobileMD["stitch/mobile/DESIGN.md\nmobile Stitch contract"]
  Stitch[Stitch MCP]
  Theme --> UI
  Theme --> UIM
  HubMD --> Stitch
  MobileMD --> Stitch
  Stitch --> UI
  Stitch --> UIM
  UI --> SB
  UIM --> SBN
  UI --> Web
  UI --> Desk
  UIM --> Mob
```

| Platform                  | UI package        | Styling                                                | Stitch viewport   |
| ------------------------- | ----------------- | ------------------------------------------------------ | ----------------- |
| Web / marketing / desktop | `@repo/ui`        | Tailwind + CSS vars from theme                         | 1280px desktop    |
| Desktop Tauri             | `@repo/ui`        | Same as web — **no third design system**               | Reuse web layouts |
| Mobile                    | `@repo/ui-mobile` | **Uniwind** + `packages/theme/dist/tokens-mobile.json` | 390px phone       |

### ConMon (this checkout)

| Piece           | Location                                                              |
| --------------- | --------------------------------------------------------------------- |
| Tokens          | `@repo/theme` — `bun run theme:build` / `theme:set`                   |
| Web UI          | `@repo/ui` (shadcn) in `apps/web`                                     |
| Mobile scaffold | `@repo/ui-mobile` + `apps/storybook-native`                           |
| Catalogs        | `apps/storybook`, `apps/storybook-native`                             |
| Design hub      | [docs/DESIGN.md](../DESIGN.md)                                        |
| Handoff         | [stitch/](../../stitch/), [prototype/](../../prototype/) at repo root |

ConMon web is **Vite PWA** (`apps/web`), not `apps/dashboard`. Tier rules: [ARCHITECTURE.md](../../ARCHITECTURE.md).

See [docs/manual/10-cross-platform-design.md](../manual/10-cross-platform-design.md).

## Workflow order

1. `bun run theme:build` (and `theme:set` if switching lyra/nova/luma)
2. Refresh the `STITCH_SPEC_SYNC` block in [stitch/mobile/DESIGN.md](../../stitch/mobile/DESIGN.md) from `brand-tokens.json` ([DESIGN.md open spec](https://stitch.withgoogle.com/docs/design-md/overview/) — see [docs/stitch/DESIGN-FORMAT.md](../../stitch/DESIGN-FORMAT.md))
3. Update [docs/DESIGN.md](../DESIGN.md) hub only if preset or Stitch project ID changed; desktop: [stitch/desktop/DESIGN.md](../../stitch/desktop/DESIGN.md)
4. Design in Stitch → export via MCP → `packages/ui` / `packages/ui-mobile`
5. Storybook stories → product app skins

Mobile MCP prompts should cite `stitch/mobile/DESIGN.md`, not the hub, for tokens and screen inventory.

Details: [stitch/README.md](../../stitch/README.md), [docs/stitch/DESIGN-FORMAT.md](../../stitch/DESIGN-FORMAT.md), [docs/manual/08-stitch-workflow.md](../manual/08-stitch-workflow.md), [docs/stitch/STITCH-TIPS.md](../../stitch/STITCH-TIPS.md).

## Commands

```bash
bun run theme:build
bun run theme:set -- nova
bun run --filter=@repo/storybook dev   # :6006
```

## Payload marketing exception

Public storefront routes use `@repo/ui` + `@repo/theme`. Payload `/admin` keeps Payload's default admin UI.

## Vendor risk

Stitch may become paid. Tokens live in `@repo/theme`; upstream design tool is pluggable.

## Checklist

- [ ] Theme built before Stitch or app dev after token changes
- [ ] Never import `@repo/ui` DOM in `apps/mobile`
- [ ] Document primitives in Storybook before shipping in product apps
- [ ] **`/grill-me`** completed before mobile DESIGN.md appendix; parity contract + screen specifications aligned with web dashboard
- [ ] Mobile DESIGN.md follows open spec ([DESIGN-FORMAT.md](../../stitch/DESIGN-FORMAT.md)); appendix in `stitch/mobile/DESIGN.md`
- [ ] Maestro `testID`s defined in `stitch/mobile/DESIGN.md` screen inventory

## Related

- [03-apps-catalog.md](./03-apps-catalog.md)
- [11-testing-pyramid.md](./11-testing-pyramid.md)
- [docs/manual/11-loading-and-feedback-states.md](../manual/11-loading-and-feedback-states.md)
