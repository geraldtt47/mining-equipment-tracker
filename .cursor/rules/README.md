# Cursor rules in this repo

**Token budget:** [docs/ai-rules-budget.md](../../docs/ai-rules-budget.md)

## Disable duplicate user-global rules

These repo files replace the same-named rules under **Cursor Settings → Rules (user-global)**. Disable the user-global copies to avoid double injection:

- `agent-device`, `context7`, `graphify`, `lucide-icons`, `mcp-json`, `opendesign-monorepo-prototype`, `product-design-pipeline`, `stock-images-and-storyset`

Keep personal-only user rules (git commit protocol, communication prefs) in Settings.

## Always applied (`alwaysApply: true`)

| File | Role |
|------|------|
| `00-project-overview.mdc` | Slim stack + pointer to `docs/agents-reference.md` |
| `dda-architecture.mdc` | DDA golden rules |
| `code-standards.mdc` | Naming, readability, comments |
| `agent-communication.mdc` | Terse vs prose |
| `eslint-precommit.mdc` | Husky / lint-staged gate |
| `graphify.mdc` | graphify before broad exploration |

**Note:** `code-standards.mdc` also requires responsive web UI; details in scoped `responsive-web.mdc`.

## Scoped (globs in frontmatter)

| Rule | When |
|------|------|
| `theme-tokens` | `apps/*`, `packages/theme` |
| `responsive-web` | `apps/web`, `packages/ui`, `apps/storybook` |
| `vite-client-*` | `apps/web` Vite SPA |
| `vite-client-guided-tours` | `apps/web` Joyride tours |
| `shadcn-radix-ui` | `packages/ui`, `apps/web`, `apps/storybook` |
| `ui-copy-capitalization` | `apps/web`, `packages/ui`, `apps/storybook` |
| `stitch-workflow` | `packages/ui`, `packages/ui-mobile`, `stitch/`, `docs/DESIGN.md` — Stitch primary |
| `product-design-pipeline` | `docs/product/`, `prototype/`, `packages/theme`, `stitch/` |
| `opendesign-monorepo-prototype` | `prototype/`, design inventory |
| `stock-images-and-storyset` | `prototype/`, `placeholder-images/`, UI apps |
| `lucide-icons` | UI packages, web, storybook, `prototype/` |
| `agent-device` | `apps/mobile/**` |
| `mcp-json` | `.cursor/mcp.json`, `.mcp.json` |
| `context7` | Manual `@context7` (library docs) |
| `nextjs-client-*` | Legacy Next template paths (if present) |
| `nextjs-server-*` | API, `lib`, `mastra` |
| `nextjs-marketing` | `apps/marketing` — local content layer, CMS-ready |
| `mobile-*` | `apps/mobile` (includes `mobile-native-capabilities` for `apps/mobile/lib` facades) |
| `testing-*` | Tests |
| `docker-local-dev` | Compose / local ports |
| `dokploy-sablier.mdc` | `compose/**` — Sablier on app (+ api if split stack) |
| `product-implementation-plan` | `docs/product/**` |

Invoke manually with `@rule-name` in chat when globs do not apply.

## Extended agent map

Not injected every turn: [docs/agents-reference.md](../../docs/agents-reference.md).
