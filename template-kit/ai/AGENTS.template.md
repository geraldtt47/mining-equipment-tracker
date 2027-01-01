# Project Guidelines — {{PROJECT_NAME}}

> **Cursor** reads this file automatically. **GitHub Copilot** uses [`.github/copilot-instructions.md`](.github/copilot-instructions.md). After edits to paired files, run `bun run sync:ai-docs`. See [docs/ai-instructions-sync.md](docs/ai-instructions-sync.md).

**Agent context:** [CONTEXT.md](CONTEXT.md) · **Architecture:** [docs/architecture/dda-blueprint.md](docs/architecture/dda-blueprint.md) (if installed) · **Template kit:** [docs/template-kit.md](docs/template-kit.md)

## Project Overview

{{PROJECT_DESCRIPTION}}

**Preset:** `{{PRESET_NAME}}` · **Topology:** `{{TOPOLOGY}}` · **Database:** `{{DATABASE_PROVIDER}}`

This is a **Bun + Turborepo** monorepo following [Domain-Driven Architecture (DDA)](docs/architecture/dda-blueprint.md).

## Workspaces

{{WORKSPACE_TABLE}}

## Commands

- `bun install` — install dependencies
- `bun dev` — dev all apps (Turborepo)
- `bun run lint` / `bun run type-check` / `bun run build`
- `bun run sync:ai-docs` — verify Cursor ↔ Copilot instruction parity
- `docker compose up -d` — local Postgres (+ MinIO when configured)

{{DATABASE_COMMANDS}}
{{E2E_COMMANDS}}

## Architecture essentials

- **Docs path:** `docs/architecture/DDA-STARTUP.md` → `docs/domain-driven-architecture/README.md` → `docs/manual/` → `docs/deployment/` · Design: `docs/DESIGN.md`, `stitch/README.md`
- **Quality gate:** `domain-driven-architecture/07-development-quality-gate.md` (Husky, ESLint)
- **Platform packages** (`@repo/*`): auth, database, payments, theme, mail, storage — shared across apps.
- **Product package** (`@{{PRODUCT_PACKAGE}}`): business logic, schemas, `./headless` hooks — see DDA blueprint § Product domain packages.
- **Apps are presentation-only**: no direct `@repo/prisma`, `convex/react`, or raw DB clients in `apps/*`.
- **Data hooks**: `@repo/database/headless` (`useRepositoryQuery`, `useRepositoryMutation`) with dual Convex/HTTP config in product headless hooks.
- **Auth**: `@repo/auth` owns configuration; apps mount HTTP only (see preset in `presets/`).

## Code style

Follow repository naming, readability, and commenting rules in `.cursor/rules/` (`code-standards.mdc`, `eslint-precommit.mdc`, `dda-architecture.mdc`). Pre-commit enforces related ESLint rules with `--max-warnings=0` via Husky → lint-staged. See [docs/quality-gate.md](docs/quality-gate.md).

- TypeScript strict mode; ESLint flat config at repo root (`eslint.config.mjs`, `eslint.shared.mjs`).
- Forms: React Hook Form + Zod (`zodResolver`); schemas in product or domain packages.
- Mutations: TanStack Query; invalidate via product hooks (smart default + optional `invalidateKeys`).

## Scoped rules (Cursor)

Apply by path or `@rule-name`:

| Scope | Rules |
|-------|--------|
| Global | `code-standards`, `agent-communication`, `dda-architecture`, `eslint-precommit`{{E2E_RULE_ROW}} |
| Dashboard (Vite) | `vite-dashboard` |
| API (Hono) | `hono-api` |
| Marketing (Next) | `nextjs-marketing` |
| Mobile (Expo) | `expo-mobile` |

## Vendor skills

Install via [skills-lock.json](skills-lock.json) and `.agents/skills/` (Better Auth, shadcn, Mastra when used). Copy from RozeBud template or run your skill installer.

## Subagents and commands

Copy from RozeBud `.cursor/agents/`, `.cursor/skills/`, `.cursor/commands/` as needed for your stack. Omit Mastra/chat commands if this product does not use them.

After editing AI docs, run `bun run sync:ai-docs`.
