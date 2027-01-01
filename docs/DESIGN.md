# DESIGN.md — Asset Conmon Tracker

> **Thin hub** for preset, Stitch project metadata, and platform links.

**Mobile Stitch:** [DESIGN.md open spec](https://stitch.withgoogle.com/docs/design-md/overview/) in [stitch/mobile/DESIGN.md](../stitch/mobile/DESIGN.md) ([format](../docs/stitch/DESIGN-FORMAT.md), [reference sample](../docs/stitch/samples/mobile-DESIGN.reference.md)) — do not duplicate mobile detail in this hub.

## Product identity

| Field | Value |
|-------|--------|
| **Display name** | Asset Conmon Tracker — must match [stitch/mobile/DESIGN.md](../stitch/mobile/DESIGN.md) YAML `name`, **Product identity**, and [BRAND.md](./BRAND.md) wordmark |
| **Do not use** | Template defaults, other products' sample names (e.g. Helpdesk, RozeBud, startup-project-template), `@repo/*`, monorepo folder names |

## Preset

- **Shadcn preset**: vega (vega | nova | luma)
- **Compiled theme**: `packages/theme/dist/vars.css` (web/desktop) + `tokens-mobile.json` (mobile Uniwind)
- **After `theme:build`:** refresh `STITCH_SPEC_SYNC` block in `stitch/mobile/DESIGN.md`; run `bun run prototype:sync-tokens` for OpenDesign HTML under `prototype/`; update preset name here if it changed
- **Brand reference**: [BRAND.md](./BRAND.md)

## Platform specs

| Platform | Contract |
|----------|----------|
| Mobile (390px) | [stitch/mobile/DESIGN.md](../stitch/mobile/DESIGN.md) |
| Desktop (Tauri) | [stitch/desktop/DESIGN.md](../stitch/desktop/DESIGN.md) — reuse web |

## Web tokens (names only)

Use semantic names from `@repo/theme` in Stitch and code. Full values: `packages/theme/dist/brand-tokens.json` after `bun run theme:build`.

## Screen inventory (web / desktop MVP)

| Screen | Status | Package target |
|--------|--------|----------------|
| Landing | selected | `@repo/ui` motion (`landing-section-fade`, `landing-mount-fade`, `auth-mount-fade`; React Bits via [react-bits.md](./manual/react-bits.md)) |
| Dashboard | | |
| | | |

Mobile screens: maintain the inventory table in `stitch/mobile/DESIGN.md` only.

## Primitives to implement

- [ ] Button
- [ ] Card
- [ ] Input
- [ ] Sheet / Dialog — mobile bottom sheets: `@gorhom/bottom-sheet` v5 via `@repo/ui-mobile`; web: Radix Sheet / Dialog in `@repo/ui`
- [ ] (product-specific)

## Stitch

- **Project URL**:
- **Project ID**:
- **MCP**: configured in Cursor per [Stitch MCP setup](https://stitch.withgoogle.com/docs/mcp/setup)
- **Mobile contract:** [stitch/mobile/DESIGN.md](../stitch/mobile/DESIGN.md) · [docs/stitch/DESIGN-FORMAT.md](../docs/stitch/DESIGN-FORMAT.md)
- **Extended tips:** [docs/stitch/STITCH-TIPS.md](../docs/stitch/STITCH-TIPS.md)

## Export checklist (summary)

1. Land in `packages/ui` (1280px) or `packages/ui-mobile` (390px)
2. Web shadcn components use **Radix UI** primitives — see [`.cursor/rules/shadcn-radix-ui.mdc`](../.cursor/rules/shadcn-radix-ui.mdc)
2. Use theme tokens only
3. Include `*.stories.tsx` before app integration

Mobile details: [stitch/mobile/DESIGN.md](../stitch/mobile/DESIGN.md)

## UI copy capitalization

| Surface | Case | Examples |
|---------|------|----------|
| Badges, buttons, card titles, filter options, empty titles | Title Case | `Sync Unavailable`, `Upload Queue Now`, `All Statuses` |
| Toasts, hints, descriptions, placeholders | Sentence case | `Password updated.`, `Waiting for PowerSync` |

Cursor rule: [`.cursor/rules/ui-copy-capitalization.mdc`](../.cursor/rules/ui-copy-capitalization.mdc). Sync status strings: [`apps/web/src/hooks/use-sync-status.ts`](../apps/web/src/hooks/use-sync-status.ts).
