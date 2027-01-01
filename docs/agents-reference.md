# Agents reference (extended)

> **Not auto-injected.** Cursor loads the slim [AGENTS.md](../AGENTS.md) each turn. Open this file (or `@docs/agents-reference.md`) when you need workspace tables, app maps, rules index, or subagent list.

---

# Asset Conmon Tracker — Project Guidelines

> **Cursor** reads [AGENTS.md](../AGENTS.md) automatically. **GitHub Copilot** uses [`.github/copilot-instructions.md`](../.github/copilot-instructions.md). Keep both in sync — run `bun run sync:ai-docs` after edits. See [docs/ai-instructions-sync.md](ai-instructions-sync.md).

**Agent context:** [CONTEXT.md](../CONTEXT.md) · **Product docs:** [docs/product/README.md](product/README.md) · **Codebase inventory:** [docs/codebase/README.md](codebase/README.md) · **Design hub:** [docs/DESIGN.md](DESIGN.md) · **Architecture:** [DDA hub](domain-driven-architecture/README.md)

## Project Overview

**Asset Conmon Tracker** is a Bun + Turborepo monorepo for tracking and monitoring construction assets. This checkout is a **slim UI scaffold** — Vite web shell, Expo mobile shell, shared component libraries, and design tokens. Backend, auth, and product domain packages are not yet installed.

| Workspace               | Name                     | Description                               |
| ----------------------- | ------------------------ | ----------------------------------------- |
| `apps/web`              | `web`                    | Vite SPA (primary web product shell)      |
| `apps/mobile`           | `@repo/mobile`           | Expo / React Native mobile app            |
| `apps/storybook`        | `@repo/storybook`        | Storybook 8 for `@repo/ui` (web catalog)  |
| `apps/storybook-native` | `@repo/storybook-native` | Expo native catalog for `@repo/ui-mobile` |
| `packages/ui`           | `@repo/ui`               | Shared web/desktop UI (shadcn primitives) |
| `packages/ui-mobile`    | `@repo/ui-mobile`        | RN Reusables + Uniwind primitives         |
| `packages/theme`        | `@repo/theme`            | Design tokens — colors, radius, fonts     |

**Domain packages:** `@repo/domain-*` + `@repo/shared` — export `./schemas`, `./services`, `./api` (React Query hooks), and `./offline` where sync applies; persistence stays in `apps/api` + `@repo/database`.

## Code Style

Follow repository naming, readability, and commenting rules in `.cursor/rules/` (`code-standards.mdc`, `eslint-precommit.mdc`). Pre-commit enforces Oxlint + Oxfmt via Husky → lint-staged; CI runs `lint:eslint` with `--max-warnings=0` via Turbo.

- TypeScript in strict mode.
- Tailwind CSS v4 with shadcn/ui primitives in `packages/ui` and `packages/ui-mobile`.
- **Web shadcn stack:** Radix UI (`radix-ui`) by default — not Base UI. See `.cursor/rules/shadcn-radix-ui.mdc`.
- **UI copy:** Title Case for short labels; sentence case for toasts and helper text. See `.cursor/rules/ui-copy-capitalization.mdc`.
- Prefer client components for interactive UI.
- For forms, use React Hook Form + Zod via `zodResolver` when product schemas exist.

## Architecture

**Documentation path:** [docs/architecture/DDA-STARTUP.md](architecture/DDA-STARTUP.md) → [DDA hub](domain-driven-architecture/README.md) → [docs/manual/](manual/) → [docs/deployment/](deployment/) · Design hub: [docs/DESIGN.md](DESIGN.md) · Mobile Stitch: [stitch/mobile/DESIGN.md](../stitch/mobile/DESIGN.md)

**Quality gate:** [domain-driven-architecture/07-development-quality-gate.md](domain-driven-architecture/07-development-quality-gate.md) (Husky, ESLint, DDA import boundaries).

### Web App (`apps/web`)

- Vite SPA in `apps/web/src/`.
- Entry: `apps/web/src/main.tsx`, root component `apps/web/src/App.tsx`.
- Mount `<AppToaster />` once in `main.tsx` inside `ThemeProvider`; fire toasts with `import { toast } from "sonner"`.
- Imports UI from `@repo/ui/components/*`.
- Theme tokens via `@repo/theme` compiled CSS.

### Mobile App (`apps/mobile`)

- Expo Router in `apps/mobile/app/`.
- Home screen: `apps/mobile/app/index.tsx`.
- Config: `apps/mobile/app.config.js` — bundle ID `com.assetconmon.tracker`, scheme `asset-conmon-tracker`.
- Imports UI from `@repo/ui-mobile/components/*`.
- Safe area: wrap screens in `SafeAreaView` (except native splash).
- Native OS APIs: capability modules in `apps/mobile/lib/` — `.cursor/rules/mobile-native-capabilities.mdc`, [manual 17](./manual/17-native-device-capabilities.md).

### Storybook

- Web: `apps/storybook` — `bun run storybook:dev`
- Native: `apps/storybook-native` — `bun run storybook-native:dev`
- Add stories under `packages/ui/src/**/*.stories.tsx` and `packages/ui-mobile/src/**/*.stories.tsx`.

### Theme

- Presets in `packages/theme/src/presets/`.
- Build: `bun run theme:build`
- Switch preset: `bun run theme:set -- vega` (vega | lyra | nova | maia | mira | luma | sera | rhea)
- After preset change, refresh `STITCH_SPEC_SYNC` block in `stitch/mobile/DESIGN.md`.

## Commands

| Command                                                | Purpose                                           |
| ------------------------------------------------------ | ------------------------------------------------- |
| `bun dev`                                              | Web + API (Vite `:5173`, Express `:3000`)         |
| `bun run dev:all`                                      | Every workspace with a `dev` script               |
| `bun run web:dev` / `bun run api:dev`                  | One app only                                      |
| `bun run repair:dev`                                   | Rebuild `node_modules`, kill ports, restart `dev` |
| `bun run mobile:dev`                                   | Mobile only                                       |
| `bun run mobile:dev:clear`                             | Mobile Metro with cache cleared (`-c`)            |
| `bun run storybook:dev`                                | Web Storybook                                     |
| `bun run storybook-native:dev`                         | Native Storybook                                  |
| `bun run theme:build`                                  | Compile theme tokens                              |
| `bun run theme:set -- <preset>`                        | Switch shadcn preset                              |
| `bun run lint` / `bun run typecheck` / `bun run build` | Quality gates                                     |
| `bun run mobile:maestro`                               | Maestro E2E flows                                 |
| `bun run template:install`                             | Re-run template kit installer                     |
| `bun run sync:ai-docs`                                 | Cursor ↔ Copilot parity check                     |

## Scoped rules (Cursor)

| Scope                        | Rules                                                                                                            |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Global                       | `code-standards`, `agent-communication`, `dda-architecture`, `eslint-precommit`                                  |
| Web (`apps/web`)             | `responsive-web`, `vite-client-*`, `vite-client-multi-step-forms`, `vite-client-guided-tours` (onboarding tours) |
| Marketing (`apps/marketing`) | `nextjs-marketing` (CMS-ready content layer)                                                                     |
| Mobile (`apps/mobile`)       | `mobile-*` (layout, forms, data-fetching when API exists)                                                        |

Full rules index: [.cursor/rules/README.md](../.cursor/rules/README.md)

## Adding components

Web components via shadcn CLI (lands in `packages/ui`). This repo uses the **Radix UI** shadcn preset (`radix-vega` in `packages/ui/components.json`) — always prefer Radix-backed primitives from `@repo/ui`.

```bash
bunx shadcn@latest add button -c packages/ui
```

When scaffolding new UI, use Radix primitives (`Dialog`, `Popover`, `AlertDialog`, `Select`, …). For searchable dropdowns, compose **Popover + Command** — do not default to Base UI Combobox. Only deviate when Radix cannot meet the requirement; document the exception in the PR.

Import in apps:

```tsx
import { Button } from "@repo/ui/components/button"
```

Rule reference: [`.cursor/rules/shadcn-radix-ui.mdc`](../.cursor/rules/shadcn-radix-ui.mdc)

## Product documentation

| Document                                                                              | Purpose                                                           |
| ------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| [docs/product/project-summary.md](product/project-summary.md)                         | Monorepo orientation                                              |
| [docs/product/project-scope.md](product/project-scope.md)                             | MVP scope and area status                                         |
| [docs/product/project-tech-stack.md](product/project-tech-stack.md)                   | Stack reference                                                   |
| [docs/product/project-user-flows.md](product/project-user-flows.md)                   | User flows                                                        |
| [docs/product/project-implementation-plan.md](product/project-implementation-plan.md) | **Master executable plan** — phases, tasks, API contracts, routes |

**Local infra:** `bun run docker:infra:up` (Postgres **:5434**, Mailpit, MinIO, PowerSync **:8080**). Optional LocalStack **:4566** when `LOCALSTACK_ENABLED=true`; `bun run aws:local:deploy` / `aws:local:destroy` → [localstack-and-aws-local-cdk.md](deployment/localstack-and-aws-local-cdk.md). Hosted sync: `https://sync.mydomain.com` (production). Port conflicts → [compose/README.md](../compose/README.md). JWT PEM setup → [powersync-configuration.md](deployment/powersync-configuration.md#generate-a-pkcs8-pem). Sync troubleshooting → [powersync-troubleshooting.md](deployment/powersync-troubleshooting.md).

## DDA notes for future growth

When adding backend, auth, or database:

- Follow [DDA hub](domain-driven-architecture/README.md).
- Apps remain presentation-only — no `@repo/prisma`, `convex/react`, or raw DB clients in `apps/*`.
- Use `bun run template:install` with `--database postgres --apps dashboard,api,mobile` when expanding beyond this scaffold.

After editing AI docs, run `bun run sync:ai-docs`.
