# Stitch operator tips

Tips for Stitch MCP export and cross-platform handoff. Procedures: [docs/manual/08-stitch-workflow.md](../manual/08-stitch-workflow.md).

**DESIGN.md open spec:** [DESIGN-FORMAT.md](./DESIGN-FORMAT.md) · [Stitch overview](https://stitch.withgoogle.com/docs/design-md/overview/) · Filled mobile sample: [samples/mobile-DESIGN.reference.md](./samples/mobile-DESIGN.reference.md)

**Mobile (390px):** use [stitch/mobile/DESIGN.md](../../stitch/mobile/DESIGN.md) — YAML + spec sections + appendix. Run **`/grill-me`** before appendix edits ([parity gate](./DESIGN-FORMAT.md#before-you-edit-the-appendix)).

## MCP setup

- Enable Stitch MCP in Cursor ([Stitch MCP setup](https://stitch.withgoogle.com/docs/mcp/setup))
- Keep project ID and URLs in [docs/DESIGN.md](../DESIGN.md)

## Viewports

| Platform                | Width  | Export target                  |
| ----------------------- | ------ | ------------------------------ |
| Web, marketing, desktop | 1280px | `packages/ui`                  |
| Mobile                  | 390px  | `packages/ui-mobile` (Uniwind) |

Do not copy-paste mobile exports into web or vice versa — re-export to the correct target.

## Export checklist

1. Tokens from `@repo/theme` only — no ad-hoc hex in specs
2. Primitives land in `packages/ui` or `packages/ui-mobile`
3. Add `*.stories.tsx` before app integration
4. Refactor Stitch output: split screen vs primitive, remove dead code

## Agent prompt pattern

```text
Export the <ScreenName> frame from Stitch project <id> as React Native components
aligned with stitch/mobile/DESIGN.md semantic tokens. Place primitives in packages/ui-mobile/src/...
Include Storybook story stub.
```

For web exports, align with `docs/DESIGN.md` / `brand-tokens.json` semantic names.

## Vendor risk

If Stitch pricing changes, tokens remain in `@repo/theme`; swap design source without rewriting apps.

## Related

- [stitch/README.md](../../stitch/README.md)
- [domain-driven-architecture/09-design-system-stitch.md](../domain-driven-architecture/09-design-system-stitch.md)
