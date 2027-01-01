# Prototype (OpenDesign / HTML handoff)

**Hybrid with Stitch:** mobile and web **screen contracts** live in [stitch/mobile/DESIGN.md](../stitch/mobile/DESIGN.md) and [docs/DESIGN.md](../docs/DESIGN.md). Use `prototype/` for OpenDesign HTML comps, variation exploration, and shared media — not as a replacement for Stitch.

## Layout

| Path | Purpose |
|------|---------|
| `_shared/` | Generated theme tokens — `bun run prototype:sync-tokens` after `bun run theme:build` |
| `web/` | 1280px handoffs for `apps/web` (desktop Tauri reuses web) |
| `mobile/` | 390px HTML comps; Stitch remains primary for RN |
| `resources/images/` | Stock / Storyset / project imagery |
| `resources/video/`, `resources/audio/` | Prototype media |

## Inventory

Register committed screens in [docs/product/design/screen-inventory.md](../docs/product/design/screen-inventory.md).

## Rules

- [`.cursor/rules/opendesign-monorepo-prototype.mdc`](../.cursor/rules/opendesign-monorepo-prototype.mdc)
- [`.cursor/rules/product-design-pipeline.mdc`](../.cursor/rules/product-design-pipeline.mdc)
- [`.cursor/rules/stitch-workflow.mdc`](../.cursor/rules/stitch-workflow.mdc) (Stitch primary)
