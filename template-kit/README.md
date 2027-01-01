# Template kit

Portable **AI instructions**, **Cursor/Copilot rules**, **devops templates**, and **architecture docs** for DDA monorepo forks (Trampit, Jengr, client projects).

RozeBud maintains this folder as the **source of truth**. The future GitHub template repo ships `template-kit/` intact; product repos install from it once at scaffold time.

## What is included

| Path | Purpose |
|------|---------|
| [`ai/`](./ai/) | `AGENTS.md`, Copilot mirror, `CONTEXT.md` templates |
| [`cursor/rules/`](./cursor/rules/) | Generic + topology-scoped Cursor rules |
| [`devops/compose/`](./devops/compose/) | helpdesk-style `compose/` overlays (dev, staging, prod) — installed when `--database postgres` + `dashboard` + `api` |
| [`devops/docker/`](./devops/docker/) | `Dockerfile.app`, entrypoint, `.dockerignore` |
| [`devops/github-workflows/`](./devops/github-workflows/) | `ci.yml`, `deploy-staging.yml`, `deploy-production.yml` (Dokploy webhooks) |
| [`presets/`](./presets/) | Preset naming and compatibility notes |
| [`packages/`](./packages/) | DDA domain package scaffolds (projections, KB, payments headless, auth presets) |
| [`e2e/`](./e2e/) | Playwright scaffolds + test DB isolation (`--database postgres`) |
| [`docs/testing/`](./docs/testing/) | E2E test database runbook template |
| [`docs/product/`](./docs/product/) | Whole-product markdown templates (summary, scope, stack, flows, implementation plan) |
| [`plans/`](./plans/) | `README.template.md` + `feature-template/` → `plans/_feature-template/` |
| [`MANIFEST.json`](./MANIFEST.json) | Machine-readable file list |

RozeBud-specific live files (`.cursor/rules/00-project-overview.mdc`, Mastra commands, `apps/web` globs) stay at the repo root. **Do not** overwrite RozeBud with `template:install` targeting `.` without `--force`.

## Install into a new project

From the **RozeBud** (or template) repo root:

```bash
bun run template:install -- \
  --target ../trampit-monorepo \
  --name "Trampit" \
  --slug trampit \
  --description "Social media scheduling for small businesses" \
  --preset trampit.sa \
  --topology split \
  --database postgres \
  --apps dashboard,api,marketing,mobile \
  --ci-branches main,staging,development \
  --copy-blueprint
```

Dry run:

```bash
bun run template:install:dry-run -- --target ../trampit-monorepo --name Trampit --slug trampit
```

### Flags

| Flag | Default | Description |
|------|---------|-------------|
| `--target` | *(required)* | Destination repo root |
| `--name` | `My SaaS` | Display name |
| `--slug` | `my-saas` | URL/database slug |
| `--description` | generic | One-line product summary |
| `--preset` | `default` | Preset id (`trampit.sa`, `jengr`, …) |
| `--topology` | `split` | `split` \| `budget-monolith` |
| `--database` | `convex` | `convex` \| `postgres` |
| `--apps` | topology default | Comma list: `dashboard,marketing,mobile,api,desktop,cli,mcp,feedback` |
| `--postgres-db` | `{slug}_db` | `POSTGRES_DB` in docker-compose; test DB defaults to `{name}_test` |
| `--ci-branches` | `main,staging,development` | GitHub Actions branch filters |
| `--copy-blueprint` | off | Copy DDA blueprint → `docs/architecture/dda-blueprint.md` |
| `--skip-ai` | off | Devops only |
| `--skip-devops` | off | AI context only |
| `--force` | off | Overwrite existing files |
| `--dry-run` | off | Print actions only |

After install:

1. Review `CONTEXT.md` and `AGENTS.md`.
2. Copy or symlink `.cursor/skills`, `.cursor/agents`, `.cursor/commands` from RozeBud if needed (not duplicated in kit — see [docs/template-kit.md](../docs/template-kit.md)).
3. Run `bun install` in the target repo.
4. Install quality-gate devDependencies (if not already present):

```bash
bun add -d husky@^8 lint-staged@^14 eslint-plugin-security eslint-plugin-no-unsanitized eslint-plugin-import
bun run prepare
```

5. Run `bun run sync:ai-docs` after editing paired Cursor/Copilot files.
6. **Postgres only:** copy `e2e/.env.example` → primary app `.env.test`, wire seed script, `bun run e2e:db:setup` (see `docs/testing/e2e-test-database.md`).

## Updating the kit from RozeBud

When RozeBud CI, Docker, or generic rules change:

1. Update live files in RozeBud (e.g. `.github/workflows/ci-cd.yml`).
2. Mirror intentional template changes into `template-kit/devops/` or `template-kit/cursor/rules/`.
3. Document in [`docs/template-kit.md`](../docs/template-kit.md) changelog.

## Related docs

- [domain-driven-architecture/README.md](../docs/domain-driven-architecture/README.md) — **modular DDA hub** (preferred for forks)
- [docs/deployment/README.md](../docs/deployment/README.md) — Docker, Dokploy, CI/CD curriculum
- [stitch/README.md](../stitch/README.md) — theme-first Stitch workflow
- [docs/template-kit.md](../docs/template-kit.md) — full guide
- [docs/ai-instructions-sync.md](../docs/ai-instructions-sync.md) — Cursor ↔ Copilot sync
- [Domain-Driven Architecture (DDA) blueprint](../docs/architecture/domain-driven-architecture-full.md) — full historical spec
