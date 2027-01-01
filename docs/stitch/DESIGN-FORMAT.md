# DESIGN.md format (Stitch open spec + product appendix)

Platform design files in this template follow the open **[DESIGN.md specification](https://stitch.withgoogle.com/docs/design-md/overview/)** used by [Google Stitch](https://stitch.withgoogle.com/). Normative references:

- [Stitch — DESIGN.md overview](https://stitch.withgoogle.com/docs/design-md/overview/)
- [Stitch — DESIGN.md specification](https://stitch.withgoogle.com/docs/design-md/specification/)
- [Open-source spec (GitHub)](https://github.com/google-labs-code/design.md/blob/main/docs/spec.md)

**Reference sample (filled product file):** [samples/mobile-DESIGN.reference.md](./samples/mobile-DESIGN.reference.md) — copy structure into your fork’s [`stitch/mobile/DESIGN.md`](../../stitch/mobile/DESIGN.md); replace product names (`@helpdesk/*` → `@repo/*`, routes, inventory).

**Coding agents:** If schema or section order is unclear, use Context7 `query-docs` with library ID `/llmstxt/michaeljeisner_github_io_stitch-docs-llms_llms-full_txt` and a query such as `DESIGN.md YAML front matter section order components`.

## Two layers in one file

| Layer                            | Format                                 | Updated by                                                              |
| -------------------------------- | -------------------------------------- | ----------------------------------------------------------------------- |
| **Machine-readable tokens**      | YAML front matter between `---` fences | `bun run theme:build` (manual paste today; optional future sync script) |
| **Human-readable spec sections** | Markdown `##` headings in fixed order  | Same as tokens — refresh with theme compile                             |
| **Product appendix**             | Markdown below sync markers            | **You** (screens, project ID, Maestro)                                  |

Stitch reads the **whole file**. Agents should treat **YAML + spec sections** as normative for colors and components; the **appendix** for routes, APIs, and `testID`s.

## YAML token schema (summary)

Per the [specification](https://stitch.withgoogle.com/docs/design-md/specification/):

```yaml
version: alpha # optional
name: <string>
description: <string> # optional
colors:
  <token-name>: "#hex"
typography:
  <token-name>:
    fontFamily: ...
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
rounded:
  sm: 0px
spacing:
  md: 16px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.md}"
    padding: 12px
```

Use `{path.to.token}` references in `components` where the spec allows.

## Spec section order (inside sync block)

Inside `<!-- STITCH_SPEC_SYNC:START -->` … `<!-- STITCH_SPEC_SYNC:END -->`:

1. YAML front matter (`---` … `---`)
2. `## Overview` (alias: Brand & Style)
3. `## Colors` (prose + light/dark reference tables)
4. `## Typography`
5. `## Layout` (alias: Layout & Spacing)
6. `## Elevation & Depth` (alias: Elevation)
7. `## Shapes`
8. `## Components`
9. `## Do's and Don'ts`

Sections may be omitted, but those present must follow this order. Extra `##` sections **after** `STITCH_SPEC_SYNC:END` are fine (parity contract, screen specifications, screen inventory, Maestro, etc.).

## Before you edit the appendix {#before-you-edit-the-appendix}

**Gate:** Invoke **`/grill-me`** in Cursor (skill: `grill-me`) **before** editing anything after `<!-- STITCH_SPEC_SYNC:END -->`. Token-only refreshes inside `STITCH_SPEC_SYNC` from `bun run theme:build` do **not** require grill-me.

**Purpose:** Align mobile Stitch design with the **implemented web dashboard** — how much feature parity you want, which web pages are the source of truth (vertical slices), RBAC, mobile-only exceptions, and explicit out-of-scope items. Grill-me walks these decisions with you one question at a time.

**Canonical references (fill per product in `stitch/mobile/DESIGN.md` → Parity contract):**

- **UI:** e.g. `apps/dashboard/src/pages/` (template fork) or `apps/web/app/...` / `apps/web/components/...` (RozeBud) — routes and key components
- **API:** same REST routes or `@repo/*/headless` contracts the dashboard uses (params, pagination, filters)

**Rule:** Every route in **Screen specifications** must list a **Web reference** (page + key components). If a control exists on web, it belongs in the mobile Stitch frame unless listed under **Mobile-only** or **Out of scope** in the Parity contract.

**Starter topics for `/grill-me`** (use as interview prompts):

1. Which web app path is canonical for this product (`apps/dashboard` vs `apps/web` vs other)?
2. MVP vertical slice: which web pages are in v1 mobile parity?
3. Full parity vs reduced mobile (charts, dense tables, admin-only tools)?
4. Mobile-only UI allowed without a web counterpart (e.g. Profile dark mode toggle)?
5. RBAC: which routes, tabs, or actions are role-gated?
6. APIs and query params that must match web (sort, pagination, filters, include flags)?
7. Explicit **out of scope** (marketing, separate customer app, invented widgets, mystery FABs)?
8. **Product naming:** Official **display name** for UI and Stitch; names that must **never** appear in frames (template defaults, other products’ samples, package scopes).

**Outputs:** Update appendix sections **Product identity**, **Parity contract**, **User flows**, **Screen specifications**, and **Screen inventory**; then design or revise Stitch frames and MCP export.

Filled example: [samples/mobile-DESIGN.reference.md](./samples/mobile-DESIGN.reference.md).

## Product naming (Stitch and UI copy) {#product-naming}

Stitch imports the full DESIGN.md file — if the **product display name** is missing or still a placeholder, frames will use the wrong branding.

| Where                                | What to set                                            |
| ------------------------------------ | ------------------------------------------------------ |
| YAML `name`                          | `{DisplayName} Mobile ({preset})`                      |
| YAML `description`                   | Product display name + audience (one line)             |
| `# Design System: …` heading         | Same display name as YAML                              |
| `## Overview`                        | Name the product in the first sentence                 |
| Appendix **Product identity**        | Display name, optional short name, **Do not use** list |
| Hub [`docs/DESIGN.md`](../DESIGN.md) | Same display name (keep in sync)                       |
| [`docs/BRAND.md`](../BRAND.md)       | Wordmark / logo text matches display name              |

**In Stitch frames:** use **display name** in titles, login, nav, empty states, and marketing strings. Do **not** use monorepo folder names, `@repo/*` scopes, or names from the [reference sample](./samples/mobile-DESIGN.reference.md) unless that is your product.

Replace `{{PRODUCT_NAME}}` in [`stitch/mobile/DESIGN.md`](../../stitch/mobile/DESIGN.md) before importing into Stitch.

## Mobile: [`stitch/mobile/DESIGN.md`](../../stitch/mobile/DESIGN.md)

- **Stitch viewport:** 390px
- **Export target:** `packages/ui-mobile` (`@repo/ui-mobile`, Uniwind)
- **Token source:** `@repo/theme` → `packages/theme/dist/brand-tokens.json` (and `tokens-mobile.json` in app code)
- **Hub:** preset and Stitch project ID live in [`docs/DESIGN.md`](../DESIGN.md) only — not duplicated in the mobile file’s token tables

### What you edit manually

Only content **after** `<!-- STITCH_SPEC_SYNC:END -->` (run **`/grill-me`** first — see [Before you edit the appendix](#before-you-edit-the-appendix)):

- **Product identity** — display name, short name, **Do not use** (wrong names for Stitch/UI copy)
- **Parity contract** — canonical web UI + API paths; web parity vs mobile-only vs out of scope
- **User flows** — testable journeys (roles, RBAC)
- **Screen specifications** — per route: web reference, layout blocks, RBAC, APIs, states, must-not-include
- Stitch project ID / URL (or keep ID in hub `docs/DESIGN.md` and link here)
- **Screen inventory** summary table (routes, frame names, states, testIDs)
- Product context, navigation notes, Stitch revision notes, Maestro flows

### What you avoid editing by hand

Inside `STITCH_SPEC_SYNC` markers: YAML, ordered spec sections, and light/dark token tables — refresh from `theme:build` output (or a future `stitch:sync-design` / `packages/theme` sync script like the Helpdesk reference repo).

## Desktop / web

- **Tauri desktop** — no separate 390px canvas; reuse web ([`stitch/desktop/DESIGN.md`](../../stitch/desktop/DESIGN.md)).
- A future `stitch/web/DESIGN.md` at **1280px** can use the same marker pattern and point exports at `@repo/ui`.

## Commands

```bash
bun run theme:build
bun run theme:set -- nova   # when @repo/theme is present in the monorepo
```

After compile, update the `STITCH_SPEC_SYNC` block in `stitch/mobile/DESIGN.md` from `packages/theme/dist/brand-tokens.json`.

## Related

- [STITCH-TIPS.md](./STITCH-TIPS.md)
- [stitch/README.md](../../stitch/README.md)
- [docs/manual/08-stitch-workflow.md](../manual/08-stitch-workflow.md)
- [domain-driven-architecture/09-design-system-stitch.md](../domain-driven-architecture/09-design-system-stitch.md)
