# 06 — Storybook & Chromatic

## Architecture

```mermaid
flowchart LR
  Theme["@repo/theme"]
  UI["@repo/ui Shadcn"]
  UIM["@repo/ui-mobile"]
  SBW["apps/storybook"]
  SBN["apps/storybook-native"]
  WEB["dashboard marketing"]
  TAU["desktop Tauri"]
  MOB["mobile Expo"]
  CHR["Chromatic"]

  Theme --> UI
  Theme --> UIM
  UI --> SBW
  UIM --> SBN
  SBW --> CHR
  UI --> WEB
  UI --> TAU
  UIM --> MOB
```

## Key rule: one web Storybook for web + desktop

| App | UI package | Storybook app |
|-----|------------|---------------|
| `apps/dashboard` | `@repo/ui` | `apps/storybook` |
| `apps/marketing` | `@repo/ui` | `apps/storybook` |
| `apps/desktop` (Tauri) | `@repo/ui` | `apps/storybook` (same) |
| `apps/mobile` | `@repo/ui-mobile` | `apps/storybook-native` |

**No `apps/storybook-desktop`.** Tauri renders the same DOM components as Vite dashboard. Optional: `apps/storybook/stories/desktop/` for window chrome wrappers only.

## Co-located stories

Every primitive in `packages/ui` and `packages/ui-mobile`:

```text
packages/ui/src/button/
├── button.tsx
├── button.stories.tsx
└── button.test.tsx
```

`apps/storybook` is the **runner** — imports from packages, loads theme CSS, provides decorators.

## Running Storybook (RozeBud today)

```bash
bun run theme:build                              # vars.css required by preview
bun run --filter=@repo/storybook dev             # http://localhost:6006
bun run --filter=@repo/storybook build           # → storybook-static/ (gitignored)

# Native catalog — Expo + @repo/ui-mobile
bun run storybook-native:dev
# See apps/storybook-native/README.md
```

Welcome story ships at `apps/storybook/stories/welcome.stories.tsx`. Add real stories under `packages/ui/src/**/*.stories.tsx`.

## Storybook configuration essentials

**`apps/storybook/.storybook/preview.tsx`:**

- Import `@repo/theme/dist/vars.css` (run `theme:build` first)
- Dark mode toolbar (toggle `dark` class)
- MSW for domain stories that need fake API data (optional next)

**`apps/storybook/.storybook/main.cjs`:**

- CommonJS config (monorepo root is `"type": "module"`)
- Vite builder via `@storybook/react-vite`
- Story globs: `packages/ui` + `apps/storybook/stories`
- Alias `@repo/ui` → `packages/ui/src`

## Example story (web)

```tsx
// packages/ui/src/button/button.stories.tsx
import type { Meta, StoryObj } from "@storybook/react";
import { Button } from "./button";

const meta: Meta<typeof Button> = {
  title: "Primitives/Button",
  component: Button,
  tags: ["autodocs"],
};
export default meta;

type Story = StoryObj<typeof Button>;

export const Default: Story = { args: { children: "Continue" } };
export const Destructive: Story = { args: { variant: "destructive", children: "Delete" } };
```

## Domain stories (composed)

Screen-level stories live in `apps/storybook/stories/` with MSW mocks — **not** in domain packages (headless stays logic-only).

```tsx
// apps/storybook/stories/billing/pricing-table.stories.tsx
// Mock @repo/payments/headless adapter with fixture data
```

## Chromatic (visual regression)

[Chromatic](https://www.chromatic.com/) snapshots Storybook on each PR.

### Setup

1. Create project at chromatic.com
2. Add `CHROMATIC_PROJECT_TOKEN` to GitHub secrets
3. CI step after Storybook build:

```bash
bun run build --filter=storybook
bun x chromatic --project-token=$CHROMATIC_PROJECT_TOKEN --exit-zero-on-changes
```

### What Chromatic catches

- Layout regressions
- Spacing / typography drift
- Dark mode breakage
- Theme token regressions after `theme:build`

### What Chromatic does NOT replace

- Maestro mobile flows (use [07-maestro-mobile-testing.md](./07-maestro-mobile-testing.md))
- Playwright full journeys
- Native-only rendering issues (use Storybook Native on simulator)

## Testing pyramid alignment

| Layer | Tool | Scope |
|-------|------|-------|
| Unit | `bun:test` | Pure logic |
| Component | Vitest + RTL | Interaction in `*.test.tsx` |
| Visual | Storybook + Chromatic | Pixel/layout |
| E2E web | Playwright | Critical paths |
| E2E mobile | Maestro | Critical paths |

## Stitch → Storybook gate

**No component ships to `apps/mobile` or `apps/dashboard` without a story.**

1. Stitch MCP export → `packages/ui-mobile/src/...`
2. Refactor to use theme tokens
3. Add `*.stories.tsx`
4. Verify in Storybook Native
5. Compose in app screen

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Theme variables missing | Run `bun run theme:build` |
| Package not found in Storybook | Add alias in `.storybook/main.ts` |
| Tauri looks different from Storybook | Ensure same `vars.css` import in both Vite entries |
