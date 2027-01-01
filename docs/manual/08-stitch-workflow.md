# 08 — Stitch Workflow (Design → Code)

## Pipeline overview

```mermaid
flowchart TB
  subgraph prep [Preparation]
    Preset[scaffold:preset --theme lyra]
    Build[theme:build]
    DesignMD[Hub + mobile contract]
  end

  subgraph stitch [Stitch]
    Canvas[Design screens]
    MCP[Stitch MCP export]
  end

  subgraph code [Implementation]
    UI[packages/ui]
    UIM[packages/ui-mobile]
    Stories[*.stories.tsx]
    Apps[apps thin skins]
  end

  subgraph verify [Verification]
    SB[Storybook]
    MAE[Maestro]
  end

  Preset --> Build --> DesignMD --> Canvas
  Canvas --> MCP --> UI
  Canvas --> MCP --> UIM
  UI --> Stories
  UIM --> Stories
  Stories --> SB
  Apps --> MAE
```

## Step-by-step

### 1. Lock theme preset

```bash
bun run scaffold:preset --name myapp --theme lyra
bun run theme:build
```

### 2. Hub and mobile contract

Copy `template-kit/templates/DESIGN.md.template` → `docs/DESIGN.md` (**thin hub**):

- Active preset name (lyra / nova / luma)
- Stitch project URL / ID
- Links to `stitch/mobile/DESIGN.md` and `stitch/desktop/DESIGN.md`

After `bun run theme:build`, refresh the `<!-- STITCH_SPEC_SYNC:START -->` … `END` block in [stitch/mobile/DESIGN.md](../../stitch/mobile/DESIGN.md) (YAML + ordered spec sections) from `packages/theme/dist/brand-tokens.json`. See [docs/stitch/DESIGN-FORMAT.md](../stitch/DESIGN-FORMAT.md) and filled sample [mobile-DESIGN.reference.md](../stitch/samples/mobile-DESIGN.reference.md).

**Before editing the mobile appendix** (product identity, parity contract, user flows, screen specifications, screen inventory): run **`/grill-me`** in Cursor — [Before you edit the appendix](../stitch/DESIGN-FORMAT.md#before-you-edit-the-appendix). Set **display name** in YAML and **Product identity** per [Product naming](../stitch/DESIGN-FORMAT.md#product-naming) (sync with hub `docs/DESIGN.md` and `docs/BRAND.md`). Align mobile with your **web dashboard** (canonical UI + API paths in the parity contract). Do not duplicate mobile tokens in `docs/DESIGN.md`.

**Theme before Stitch** — sync mobile contract so web and mobile do not drift.

For mobile Stitch, import the whole [stitch/mobile/DESIGN.md](../../stitch/mobile/DESIGN.md) per [Stitch DESIGN.md overview](https://stitch.withgoogle.com/docs/design-md/overview/).

See also [docs/stitch/STITCH-TIPS.md](../stitch/STITCH-TIPS.md) and [stitch/README.md](../../stitch/README.md).

### 3. Design in Stitch by platform

| Platform | Stitch viewport | Export skill |
|----------|-----------------|--------------|
| Web / marketing / **desktop** | 1280px desktop | `stitch-shadcn-ui` or React web |
| **Mobile** | 390px phone | `stitch-react-native-components` |
| Desktop Tauri | **Do not design separately** | Reuse web layouts |

Stitch can convert mobile ↔ web — always **re-export to the correct target package**, not copy-paste between platforms.

### 4. Export via MCP

Configure Stitch MCP in Cursor (see [Google Stitch MCP setup](https://stitch.withgoogle.com/docs/mcp/setup)).

Typical agent prompt:

```text
Export the Home screen from Stitch project <id> as React Native components
aligned with stitch/mobile/DESIGN.md tokens. Place in packages/ui-mobile/src/screens/home/
```

### 5. Refactor export (mandatory)

Stitch output is a starting point:

- Move primitives to `packages/ui-mobile/src/<component>/`
- Replace hardcoded colors with Uniwind classes from `tokens-mobile.json`
- Split screen vs reusable parts
- Delete dead code / web-only elements from mobile exports

### 6. Add Storybook story (gate)

```bash
bun run generate:component --package ui-mobile --name CoachingCard
```

Verify in `apps/storybook-native` before using in `apps/mobile`.

### 7. Compose app screen

`apps/mobile/app/(tabs)/index.tsx` imports from `@repo/ui-mobile` + `@repo/<product>/headless`.

## Mandatory rule

> **Every Stitch-derived component gets a story before it ships to apps.**

## Fast launch (few days)

| Day | Stitch |
|-----|--------|
| 1 | 3 mobile screens + 2 web screens in Stitch |
| 2 | Export + 5 primitives with stories |
| 3 | 1 Maestro flow on exported screens |
| 4+ | Iterate in Stitch for polish; re-export deltas only |

## Cursor rules integration

After publish, `template-kit/cursor/rules/stitch-workflow.mdc` is injected into product repos — agents follow the same pipeline.

## Related docs

- [05-theme-and-brand.md](./05-theme-and-brand.md)
- [06-storybook-chromatic.md](./06-storybook-chromatic.md)
- [10-cross-platform-design.md](./10-cross-platform-design.md)
- [docs/stitch/STITCH-TIPS.md](../stitch/STITCH-TIPS.md)
- [stitch/README.md](../../stitch/README.md)
- [docs/DESIGN.md](../DESIGN.md)
