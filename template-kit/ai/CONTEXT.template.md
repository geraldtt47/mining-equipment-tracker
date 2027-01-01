# {{PROJECT_NAME}} — agent context

Short-lived **orientation** for AI coding agents. Update when preset, apps, or database provider changes.

## Identity

| Field | Value |
|-------|--------|
| **Product** | {{PROJECT_NAME}} |
| **Slug** | `{{PROJECT_SLUG}}` |
| **Description** | {{PROJECT_DESCRIPTION}} |
| **Preset** | `{{PRESET_NAME}}` |
| **Topology** | `{{TOPOLOGY}}` |
| **Database** | `{{DATABASE_PROVIDER}}` |
| **Product package** | `@{{PRODUCT_PACKAGE}}` |

## Enabled apps

{{ENABLED_APPS_LIST}}

## Backend shape

{{BACKEND_SHAPE}}

## Do / don't

| Do | Don't |
|----|--------|
| Import `@{{PRODUCT_PACKAGE}}` and `@repo/*` platform packages | Import `convex/react` or `@repo/prisma` inside `apps/*` |
| Use `@repo/database/headless` + product headless for data | Put product logic in `@repo/database` |
| Mount auth via preset (`@repo/auth` config, thin HTTP glue) | Duplicate Better Auth plugin lists in apps |
| Read [docs/architecture/dda-blueprint.md](docs/architecture/dda-blueprint.md) before structural changes | Copy RozeBud coaching/Mastra patterns unless this product uses them |

## Auth URL

- Set `BETTER_AUTH_URL` to the preset’s public auth origin (see DDA blueprint § Auth mount table).
- Client apps use `@repo/auth/client` with that base URL.

## Local dev

```bash
bun install
bun dev
{{LOCAL_DEV_EXTRA}}
```

## Docs index

- [AGENTS.md](AGENTS.md) — workspace map and commands
- [docs/product/project-summary.md](docs/product/project-summary.md) — product orientation (scope, stack, flows, phases)
- [plans/README.md](plans/README.md) — feature epics index
- [docs/template-kit.md](docs/template-kit.md) — how this repo was scaffolded
- [docs/ai-instructions-sync.md](docs/ai-instructions-sync.md) — Cursor/Copilot sync
