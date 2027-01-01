# 01 — New Project Workflow (Idea → Launch)

## Start here: DDA template install (new repo or existing checkout)

If you are **forking the template** or **pulling DDA into an existing repo**, read **[docs/product/README.md](../product/README.md)** first. It links the full path:

1. **[docs/template-kit.md](../template-kit.md)** — `bun run template:install` options and outputs
2. **[template-kit/README.md](../../template-kit/README.md)** — copy-paste install command
3. **[domain-driven-architecture/13-scaffold-template-kit.md](../domain-driven-architecture/13-scaffold-template-kit.md)** — manual copy list
4. **[docs/manual/03-scaffold-commands.md](./03-scaffold-commands.md)** — CLI reference (`template:install`, `sync:ai-docs`, theme, seed)

Then fill **`docs/product/*.md`** (installer seeds templates) and use **`plans/`** for large epics — [hub §19](../domain-driven-architecture/19-product-documentation-and-plans.md).

---

## Overview

```mermaid
sequenceDiagram
  participant You
  participant Refine as ChatGPT_Gemini
  participant Grill as grill_me
  participant GH as GitHub_Template
  participant Code as Monorepo
  participant Stitch
  participant SB as Storybook

  You->>Refine: Rough idea
  Refine->>You: Refined concept
  You->>Grill: Fill project-scope templates
  Grill->>You: scope + tech-stack + phases
  You->>GH: Use this template
  GH->>Code: Clone new repo
  You->>Code: scaffold:preset + scaffold:product
  You->>Code: theme:build + hub + stitch/mobile/DESIGN.md
  You->>Stitch: Mobile from stitch/mobile/DESIGN.md
  Stitch->>Code: MCP export to ui packages
  Code->>SB: Stories before apps
  You->>Code: Maestro + deploy Dokploy
```

## Phase 0 — Refine the idea (30–60 min)

Use ChatGPT or Gemini to clarify:

- Target user and core job-to-be-done
- MVP scope (one sentence)
- Monetization (subscriptions, credits, one-time)
- Region (ZA default → Paystack; US/EU → consider Stripe preset)
- Platforms needed (web only vs web + mobile)

Output: rough notes — not code yet.

## Phase 1 — Grill-me documentation (1–2 hours)

Copy templates into **`docs/product/`** (or run `template:install` to generate them):

| File                                          | Purpose                         |
| --------------------------------------------- | ------------------------------- |
| `docs/product/project-scope.md`               | What, why, who, success metrics |
| `docs/product/project-tech-stack.md`          | Locked preset choices           |
| `docs/product/project-implementation-plan.md` | Phased delivery checklist       |

Run **grill-me** in Cursor against these files until decisions are explicit (DB, billing track, tenancy, apps enabled).

## Phase 2 — Create repo from template (15 min)

```bash
# GitHub UI: Use this template → create repo
# Or CLI (when gh is installed):
gh repo create myapp --template YOUR_GITHUB_ORG/dda-startup-template --private

git clone git@github.com:YOUR_GITHUB_ORG/myapp.git
cd myapp
bun install
cp .env.example .env.local
```

## Phase 3 — Scaffold preset + product domain (15 min)

```bash
# Product configuration
bun run scaffold:preset \
  --name myapp \
  --topology split \
  --database convex \
  --billing domain-payments \
  --tenancy single \
  --theme lyra \
  --region za

# Domain package (business logic)
bun run scaffold:product --name myapp
# → packages/myapp-core/
```

## Phase 4 — Theme + design contract (30 min)

```bash
bun run theme:build
cp template-kit/templates/DESIGN.md.template docs/DESIGN.md
cp template-kit/templates/BRAND.md.template docs/BRAND.md
# Fill BRAND.md (colors, fonts, logo paths)
# Hub docs/DESIGN.md (preset, Stitch ID); theme:build → STITCH_SPEC_SYNC in stitch/mobile/DESIGN.md
# Before mobile appendix: /grill-me → Parity contract, Screen specifications (see docs/stitch/DESIGN-FORMAT.md)
```

See [05-theme-and-brand.md](./05-theme-and-brand.md) and [08-stitch-workflow.md](./08-stitch-workflow.md).

## Phase 5 — Design in Stitch (2–8 hours)

1. Run **`/grill-me`** if the [stitch/mobile/DESIGN.md](../../stitch/mobile/DESIGN.md) appendix is not yet filled (web↔mobile parity) — [Before you edit the appendix](../stitch/DESIGN-FORMAT.md#before-you-edit-the-appendix)
2. Import or mirror [stitch/mobile/DESIGN.md](../../stitch/mobile/DESIGN.md) for mobile (390px); hub `docs/DESIGN.md` for web preset / project ID
3. Design mobile screens at 390px width (frames match **Screen specifications**)
4. Design web/marketing at 1280px width
5. Do **not** design separate desktop — reuse web layouts (Tauri)

Export via Stitch MCP → refactor into `packages/ui` / `packages/ui-mobile`.

**Rule:** Every exported component gets a `.stories.tsx` before use in apps.

## Phase 6 — Implement + verify (ongoing)

```bash
# Dev all enabled apps
bun run dev

# Component catalog
bun run dev --filter=storybook
bun run dev --filter=storybook-native

# Tests
bun run test
bun run test:component
maestro test apps/mobile/maestro/flows/
```

## Phase 7 — Deploy (Dokploy on VPS)

1. Push to GitHub
2. Create Dokploy app per service (web, api, workers)
3. Set env from `docs/product/project-tech-stack.md`
4. Point observability: SigNoz `service.name=myapp-api`, Langfuse project

See [09-observability-vps.md](./09-observability-vps.md).

## Launch checklist (MVP)

- [ ] `docs/product/project-scope.md` complete
- [ ] Preset committed (`presets/myapp.ts`)
- [ ] Auth flows work (signup, login, reset)
- [ ] Billing track chosen and tested (one test payment)
- [ ] Storybook stories for all new UI primitives
- [ ] At least one Maestro happy-path flow (mobile)
- [ ] Sentry + Langfuse receiving events
- [ ] README sanitized for public showcase (if open source)

## Fast path (idea → demo in days)

| Day | Focus                                     |
| --- | ----------------------------------------- |
| 1   | Grill-me docs + scaffold + auth           |
| 2   | Core domain hooks + one screen            |
| 3   | Stitch mobile + 3 components with stories |
| 4   | Payment + one AI feature                  |
| 5   | Maestro smoke + Dokploy deploy            |

Skip: Enterprise modules, full E2E matrix, multi-region.
