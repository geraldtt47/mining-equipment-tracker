# Mobile DESIGN.md — template (Stitch contract, 390px)

> **Canonical mobile Stitch input** — import this entire file into Stitch. **Set product name** in YAML + [Product identity](#product-identity) before designing (replace `{{PRODUCT_NAME}}`). Follow [DESIGN.md open spec](https://stitch.withgoogle.com/docs/design-md/overview/) ([format guide](../../docs/stitch/DESIGN-FORMAT.md#product-naming)).

<!-- STITCH_SPEC_SYNC:START -->
---
version: alpha
name: "Asset Conmon Tracker Mobile (vega)"
description: "Asset Conmon Tracker mobile app — construction asset monitoring and tracking"
colors:
  background: "oklch(1 0 0)"
  foreground: "oklch(0.145 0 0)"
  card: "oklch(1 0 0)"
  card-foreground: "oklch(0.145 0 0)"
  popover: "oklch(1 0 0)"
  popover-foreground: "oklch(0.145 0 0)"
  primary: "oklch(0.205 0 0)"
  primary-foreground: "oklch(0.985 0 0)"
  secondary: "oklch(0.97 0 0)"
  secondary-foreground: "oklch(0.205 0 0)"
  muted: "oklch(0.97 0 0)"
  muted-foreground: "oklch(0.556 0 0)"
  accent: "oklch(0.97 0 0)"
  accent-foreground: "oklch(0.205 0 0)"
  destructive: "oklch(0.577 0.245 27.325)"
  border: "oklch(0.922 0 0)"
  input: "oklch(0.922 0 0)"
  ring: "oklch(0.708 0 0)"
typography:
  headline-lg:
    fontFamily: "Outfit Variable"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: -0.02em
  body-md:
    fontFamily: "Outfit Variable"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  label-md:
    fontFamily: "Outfit Variable"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.4
  caption:
    fontFamily: "Outfit Variable"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.35
rounded:
  none: 0px
  sm: "0.375rem"
  md: "0.5rem"
  lg: "0.625rem"
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    padding: 12px
  button-secondary:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.secondary-foreground}"
    rounded: "{rounded.md}"
    padding: 12px
  input-default:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    padding: 8px
  card-default:
    backgroundColor: "{colors.card}"
    textColor: "{colors.card-foreground}"
    rounded: "{rounded.md}"
    padding: 16px
---
# Design System: Asset Conmon Tracker Mobile

_Machine-readable tokens in YAML front matter above. Last sync: 2026-08-17 (`bun run theme:build`). Preset: **vega** | **nova** | **luma**._

## Overview

**Asset Conmon Tracker** mobile — platform for tracking and monitoring construction assets. Stitch canvas: **390px**. Implementation: Expo Router, Uniwind, `@repo/ui-mobile`. Replace hex placeholders in YAML and tables after `bun run theme:build` from `packages/theme/dist/brand-tokens.json`.

## Colors

Semantic tokens — YAML holds light palette; maintain **light** and **dark** reference tables below (see [reference sample](../../docs/stitch/samples/mobile-DESIGN.reference.md) for a filled example).

- **primary:** CTAs, links, active tab
- **background:** Screen base
- **foreground:** Primary text
- **muted-foreground:** Secondary text, placeholders
- **destructive:** Errors, delete actions
- **border:** Dividers, input borders
- **card:** Elevated surfaces

### Light mode reference

| Token | Hex | Typical use |
|-------|-----|-------------|
| background | (from theme:build) | Screen base |
| foreground | (from theme:build) | Primary text |
| primary | (from theme:build) | CTAs, links |
| primary-foreground | (from theme:build) | Text on primary |
| secondary | (from theme:build) | Secondary actions |
| muted | (from theme:build) | Subtle fills |
| muted-foreground | (from theme:build) | Secondary text |
| destructive | (from theme:build) | Errors |
| border | (from theme:build) | Dividers |
| card | (from theme:build) | Surfaces |

### Dark mode reference

| Token | Hex | Typical use |
|-------|-----|-------------|
| background | (from theme:build) | Screen base |
| foreground | (from theme:build) | Primary text |
| primary | (from theme:build) | CTAs, links |
| primary-foreground | (from theme:build) | Text on primary |
| secondary | (from theme:build) | Secondary actions |
| muted | (from theme:build) | Subtle fills |
| muted-foreground | (from theme:build) | Secondary text |
| destructive | (from theme:build) | Errors |
| border | (from theme:build) | Dividers |
| card | (from theme:build) | Surfaces |

## Typography

- **Primary sans:** per active preset — headlines, body, labels (YAML typography scale).
- **Mono:** metrics, timestamps (if preset provides mono).
- **headline-lg:** Screen titles.
- **body-md:** Default body and inputs.
- **label-md:** Field and button labels.

## Layout

- **Stitch viewport:** 390px phone width.
- **Safe area:** Full-screen layouts respect notches and home indicators.
- **Touch targets:** Minimum 44pt for primary actions.
- **Spacing scale:** 4 / 8 / 16 / 24 / 32px (YAML spacing).
- **Navigation:** Expo Router — document auth gate, tabs, stacks, modals.

## Elevation & Depth

Flat product UI: hierarchy via **background / card / border** contrast. Reserve strong color for primary CTAs and destructive actions.

## Shapes

Per preset (Vega: **0.625rem** base radius — classic rounded shadcn look). Match YAML `rounded` scale after `theme:build`.

## Components

Target `@repo/ui-mobile` (Uniwind `className`). YAML `components` maps atoms (button-primary, input-default, card-default). Stitch exports land in `packages/ui-mobile/src/` before app screens import them.

## Do's and Don'ts

- Do use semantic token names and values from this file — no ad-hoc colors in frames.
- Do design at **390px**; export to `packages/ui-mobile`, not directly into `apps/mobile/app/`.
- Do split Stitch output into primitives vs screen layout; remove web-only markup.
- Don't copy-paste mobile frames into web (1280px) or vice versa.
- Don't put API calls in exported presentational components.
- Do add Storybook stories in `apps/storybook-native` before app integration.

<!-- STITCH_SPEC_SYNC:END -->

## Product identity {#product-identity}

_Set before Stitch import and keep in sync with [docs/DESIGN.md](../../docs/DESIGN.md) and [docs/BRAND.md](../../docs/BRAND.md)._

| Field | Value |
|-------|--------|
| **Display name** | `Asset Conmon Tracker` — use in all Stitch frames (login title, nav, copy) |
| **Short name** | Conmon |
| **YAML `name`** | Must match: `Asset Conmon Tracker Mobile (vega)` |
| **Do not use in UI** | `RozeBud`, `Helpdesk`, `startup-project-template`, `asset-conmon-tracker`, `@repo/*`, repo folder names, or other products’ sample names |

## Stitch operator tips

- Enable Stitch MCP: [Stitch MCP setup](https://stitch.withgoogle.com/docs/mcp/setup)
- **Format:** [docs/stitch/DESIGN-FORMAT.md](../../docs/stitch/DESIGN-FORMAT.md)
- **Parity gate:** Run **`/grill-me`** before editing this appendix — [Before you edit the appendix](../../docs/stitch/DESIGN-FORMAT.md#before-you-edit-the-appendix)
- **Reference sample:** [docs/stitch/samples/mobile-DESIGN.reference.md](../../docs/stitch/samples/mobile-DESIGN.reference.md)
- **Viewport:** 390px only
- **Export target:** `packages/ui-mobile/src/...`
- **Procedures:** [docs/manual/08-stitch-workflow.md](../../docs/manual/08-stitch-workflow.md)

### MCP prompt pattern

```text
Using stitch/mobile/DESIGN.md (YAML + appendix: Parity contract, Screen specifications) and the <FrameName> frame from Stitch project <id>,
export React Native components with Uniwind classNames into packages/ui-mobile/src/<feature>/.
Match layout blocks and RBAC in Screen specifications. Include a Storybook story stub. No API calls in presentational exports.
```

## Stitch project

- **Project ID:** _(or document in hub [docs/DESIGN.md](../../docs/DESIGN.md))_
- **Project URL:** _(optional)_

## Parity contract

_Fill after `/grill-me` with your product’s web dashboard as source of truth._

- **Canonical UI reference:** _(e.g. `apps/dashboard/src/pages/` or `apps/web/app/...` — route entry + page components)_
- **Canonical API reference:** _(e.g. `apps/api` REST or `@repo/<product>/headless` — same params and RBAC as web)_
- **Rule:** Every **Screen specifications** subsection lists a **Web reference**. Web controls belong on mobile unless listed below.
- **Web parity (v1):** _(bullet list of web pages/features in scope for mobile)_
- **Mobile-only:** _(UI on mobile without web counterpart — justify in grill-me)_
- **Out of scope:** _(marketing, customer app, features not on web, invented widgets)_

## Product context

- **Users:** _(roles from `@repo/auth` / shared types)_
- **Mobile role:** Supporting client — parity with web dashboard where routes overlap; RBAC hides admin-only UI.
- **Domain / AI:** _(product-specific capabilities mirrored from web, if any)_

## Navigation (Expo Router)

- Auth gate: unauthenticated → `(auth)/login`
- Tabs / stacks / modals — align with **User flows** and web nav where applicable
- Loading: skeletons; inline errors on forms; load-error patterns mirroring web

## User flows

_Testable journeys for Stitch frames and Maestro (fill after grill-me):_

1. **Core role — happy path:** _(e.g. login → primary tab → detail → key action)_
2. **Admin / RBAC:** _(flows only some roles see; what is hidden for others)_

## Screen specifications

Each subsection is normative for Stitch @ 390px. Use semantic tokens from the YAML block above. **Add one `###` block per route.**

### `(auth)/login` — `Mobile/Login` _(example stub — replace or remove)_

- **Web reference:** _(`path/to/LoginPage.tsx` on canonical web app)_
- **Layout blocks (top → bottom):** logo; card; email; password; errors; primary CTA
- **RBAC:** Public; redirect when session exists
- **APIs:** _(auth sign-in + shared schema)_
- **States:** submitting; field validation; API error
- **Must not include:** _(controls not on web unless grill-me approved mobile-only)_

_Add more routes: `(tabs)/index`, list, detail, admin-only screens, tab chrome._

## Screen inventory

_Update rows when routes or web parity changes. Run `/grill-me` before major appendix edits._

| Route | User stories | Components | API / hooks | States | Stitch frame | testID prefix |
|-------|--------------|------------|-------------|--------|--------------|---------------|
| `(auth)/login` | | Button, Input | | loading, error | `Mobile/Login` | `login-` |
| `(tabs)/…` | | | `@repo/*/headless` | | | |

## Component scope

- **In scope:** `@repo/ui-mobile` primitives + Stitch exports into `packages/ui-mobile`
- **Out of scope / quarantine:** demo kits, features not on web dashboard

## Domain vocabulary

- _(enums, status values, roles — match `@repo/schemas` / web)_

## Stitch revision notes

_When Stitch frames drift from **Screen specifications**, list frame names and use:_

```text
Revise <FrameName> at 390px to match stitch/mobile/DESIGN.md "## Screen specifications" for that route.
Web reference components are listed per screen. Do not add controls absent from web except items listed under Mobile-only in Parity contract.
```

## Stitch → code

1. **`/grill-me` / parity Q&A** → update **Product identity**, **Parity contract**, **User flows**, **Screen specifications**, **Screen inventory**
2. Run `bun run theme:build` when preset/tokens change (refreshes `STITCH_SPEC_SYNC` block only — do not edit inside sync markers)
3. Design in Stitch (390px) → MCP export → `packages/ui-mobile/src/...`
4. Story in `apps/storybook-native` before `apps/mobile` integration
5. Hub [docs/DESIGN.md](../../docs/DESIGN.md): update only if preset or Stitch project ID changed

## Maestro

Document flows aligned with **User flows**. See [docs/manual/07-maestro-mobile-testing.md](../../docs/manual/07-maestro-mobile-testing.md).
