# Project Guidelines — {{PROJECT_NAME}}

> **GitHub Copilot** entry point. Cursor uses [AGENTS.md](../../AGENTS.md). Keep bodies in sync — `bun run sync:ai-docs`. See [docs/ai-instructions-sync.md](../../docs/ai-instructions-sync.md).

**Agent context:** [CONTEXT.md](../../CONTEXT.md)

## Project Overview

{{PROJECT_DESCRIPTION}}

**Preset:** `{{PRESET_NAME}}` · **Topology:** `{{TOPOLOGY}}` · **Database:** `{{DATABASE_PROVIDER}}`

Bun + Turborepo monorepo — DDA template. Full index: [AGENTS.md](../../AGENTS.md).

## Workspaces

{{WORKSPACE_TABLE}}

## Commands

- `bun install` / `bun dev` / `bun run lint` / `bun run type-check` / `bun run build`
- `bun run sync:ai-docs`
- `docker compose up -d` (when `DATABASE_PROVIDER=postgres`)

{{DATABASE_COMMANDS}}

## Architecture

- Platform `@repo/*` packages; product `@{{PRODUCT_PACKAGE}}`.
- Apps do not import `convex/react` or `@repo/prisma` directly.
- Auth config in `@repo/auth`; HTTP mount per preset (see CONTEXT.md).
- Architecture spec: `docs/architecture/dda-blueprint.md`

## Scoped instructions

Mirrors under `.github/instructions/` — sync with `.cursor/rules/` via `bun run sync:ai-docs`.

- Global: code-standards, agent-communication, dda-architecture
- Client/server/mobile/testing: add Copilot mirrors when you copy rules from RozeBud
