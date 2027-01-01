# Stitch design workflow

Canonical flow for **theme-first** design across web, desktop, and mobile.

## Mobile single-file contract

For **390px mobile** work in Stitch, import the whole [mobile/DESIGN.md](./mobile/DESIGN.md) file. It follows the [DESIGN.md open spec](https://stitch.withgoogle.com/docs/design-md/overview/) ([format guide](../docs/stitch/DESIGN-FORMAT.md)): YAML front matter + ordered spec sections + manual appendix. Filled example: [mobile-DESIGN.reference.md](../docs/stitch/samples/mobile-DESIGN.reference.md). Do not split mobile tokens across [docs/DESIGN.md](../docs/DESIGN.md).

[docs/DESIGN.md](../docs/DESIGN.md) is a **thin hub** (preset, Stitch project ID, links). Long-form operator notes: [docs/stitch/STITCH-TIPS.md](../docs/stitch/STITCH-TIPS.md).

## Order of operations

1. `bun run theme:build` — compile `@repo/theme` to `vars.css`, `tokens-mobile.json`, `brand-tokens.json`
2. Refresh the `<!-- STITCH_SPEC_SYNC:START -->` … `END` block in [mobile/DESIGN.md](./mobile/DESIGN.md) from `packages/theme/dist/brand-tokens.json` (YAML + spec sections; see [DESIGN-FORMAT.md](../docs/stitch/DESIGN-FORMAT.md))
3. Before **appendix** work (parity, screen specs, inventory): run **`/grill-me`** — [Before you edit the appendix](../docs/stitch/DESIGN-FORMAT.md#before-you-edit-the-appendix); set **Product identity** / display name ([naming](../docs/stitch/DESIGN-FORMAT.md#product-naming)) so Stitch does not use template or sample app names
4. Update [docs/DESIGN.md](../docs/DESIGN.md) **only** if preset name or Stitch project ID changed
5. Platform contracts:
   - [mobile/DESIGN.md](./mobile/DESIGN.md) — 390px, `@repo/ui-mobile`, Expo Router IA + screens
   - [desktop/DESIGN.md](./desktop/DESIGN.md) — reuse web; Tauri shares `@repo/ui`
6. Design in Stitch (project ID in `docs/DESIGN.md`)
7. Export via Stitch MCP → `packages/ui` (1280px) or `packages/ui-mobile` (390px)
8. Add Storybook stories (`apps/storybook`, `apps/storybook-native`)
9. Compose thin screens in `apps/*`

## Token preset version

Record active preset and last sync in the mobile file’s generated spec header (inside `STITCH_SPEC_SYNC`) when refreshed after `theme:build`.

## Operator tips

[docs/stitch/STITCH-TIPS.md](../docs/stitch/STITCH-TIPS.md)

## Procedures

[docs/manual/08-stitch-workflow.md](../docs/manual/08-stitch-workflow.md)

## Hub

[domain-driven-architecture/09-design-system-stitch.md](../docs/domain-driven-architecture/09-design-system-stitch.md)
