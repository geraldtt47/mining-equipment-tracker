# Template kit — portable AI context and devops

This document explains how to **carry RozeBud’s DDA instructions, Cursor rules, CI workflows, and Docker templates** into new product repos (Trampit, Jengr, client projects) without copying RozeBud-specific coaching/Mastra content.

**Kit location:** [`template-kit/`](../template-kit/) · **Installer:** `bun run template:install`

---

## Why this exists

| Problem                                                     | Solution                                                                    |
| ----------------------------------------------------------- | --------------------------------------------------------------------------- |
| DDA blueprint alone doesn’t configure Cursor                | `template-kit/ai` → `AGENTS.md`, `CONTEXT.md`, `.cursor/rules/`             |
| RozeBud `AGENTS.md` references `apps/web`, Mastra, coaching | Templated `AGENTS.md` with your apps and preset                             |
| CI/Docker differ per product but share shape                | `template-kit/devops` → `docker-compose.yml`, `.github/workflows/ci-cd.yml` |
| Cursor vs Copilot drift                                     | `scripts/sync-ai-instructions.ts` copied to target + `bun run sync:ai-docs` |

RozeBud keeps **live** instructions at the repo root (product-specific). The **template kit** is the portable subset for forks.

---

## What gets installed

### AI context

| Output                                  | Source                                             |
| --------------------------------------- | -------------------------------------------------- |
| `AGENTS.md`                             | `template-kit/ai/AGENTS.template.md`               |
| `CONTEXT.md`                            | `template-kit/ai/CONTEXT.template.md`              |
| `.github/copilot-instructions.md`       | `template-kit/ai/copilot-instructions.template.md` |
| `.cursor/rules/code-standards.mdc`      | Static (generic)                                   |
| `.cursor/rules/agent-communication.mdc` | Static                                             |
| `.cursor/rules/eslint-precommit.mdc`    | Static (Husky pre-commit gate)                     |
| `.cursor/rules/dda-architecture.mdc`    | Static (DDA golden rules)                          |
| `.cursor/rules/00-project-overview.mdc` | From template + your project vars                  |
| `.cursor/rules/vite-dashboard.mdc`      | If `dashboard` in `--apps`                         |
| `.cursor/rules/hono-api.mdc`            | If `api` in `--apps`                               |
| `.cursor/rules/nextjs-marketing.mdc`    | If `marketing` in `--apps`                         |
| `.cursor/rules/expo-mobile.mdc`         | If `mobile` in `--apps`                            |
| `docs/ai-instructions-sync.md`          | Copied from RozeBud                                |
| `scripts/sync-ai-instructions.ts`       | Copied from RozeBud                                |
| `.cursor/rules/testing-e2e.mdc`         | If `--database postgres`                           |
| `docs/testing/e2e-test-database.md`     | Postgres E2E test DB runbook                       |
| `e2e/**`                                | Playwright workspace scaffolds (postgres only)     |

### Product documentation

| Output                                        | Source                                                                       |
| --------------------------------------------- | ---------------------------------------------------------------------------- |
| `docs/product/project-summary.md`             | `template-kit/docs/product/project-summary.template.md`                      |
| `docs/product/project-scope.md`               | `project-scope.template.md`                                                  |
| `docs/product/project-tech-stack.md`          | `project-tech-stack.template.md`                                             |
| `docs/product/project-user-flows.md`          | `project-user-flows.template.md`                                             |
| `docs/product/project-implementation-plan.md` | `project-implementation-plan.template.md`                                    |
| `plans/README.md`                             | `template-kit/plans/README.template.md` (skipped if exists unless `--force`) |
| `plans/_feature-template/`                    | Copy of `template-kit/plans/feature-template/`                               |

Hub: [domain-driven-architecture/19-product-documentation-and-plans.md](docs/domain-driven-architecture/19-product-documentation-and-plans.md).

Optional: `docs/architecture/dda-blueprint.md` with `--copy-blueprint`.

### Devops

| Output                                    | Source                                                                                                                                                                                                                              |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docker-compose.yml`                      | Postgres dev DB at repo root (legacy local)                                                                                                                                                                                         |
| `compose/*`, `docker/*`, `.dockerignore`  | When postgres + `dashboard` + `api`: `devops/compose/`, `devops/docker/`                                                                                                                                                            |
| `.github/workflows/ci.yml`                | `devops/github-workflows/ci.template.yml` (Dokploy stack)                                                                                                                                                                           |
| `.github/workflows/deploy-staging.yml`    | `deploy-staging.template.yml`                                                                                                                                                                                                       |
| `.github/workflows/deploy-production.yml` | `deploy-production.template.yml`                                                                                                                                                                                                    |
| `.github/workflows/ci-cd.yml`             | Monolithic CI template (always)                                                                                                                                                                                                     |
| `eslint.config.mjs` + `eslint.shared.mjs` | Portable naming/security + DDA import zones — **both required** at repo root; Husky uses lint-staged → `eslint`, not these files directly. See [docs/manual/13-package-json-scripts.md](../docs/manual/13-package-json-scripts.md). |
| `.lintstagedrc.cjs` + `.husky/pre-commit` | Pre-commit ESLint with `--max-warnings=0`                                                                                                                                                                                           |
| `docs/quality-gate.md`                    | Full Husky + standards migration guide                                                                                                                                                                                              |
| `apps/api/Dockerfile`                     | If `api` enabled                                                                                                                                                                                                                    |

### Not installed automatically (copy manually from RozeBud)

| Asset                                                                  | Why manual                                                                                                                    |
| ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `packages/projections`, `packages/knowledge-base`, `packages/payments` | Full domain implementations — copy live trees from RozeBud or use `template-kit/packages/` scaffolds as reference (see below) |
| `.cursor/skills/`, `.cursor/agents/`, `.cursor/commands/`              | Stack-specific (Mastra, chat, Playwright)                                                                                     |
| `.github/instructions/**`                                              | Generated/synced after you add Copilot mirrors                                                                                |
| `.agents/skills/`, `skills-lock.json`                                  | Vendor skills — run skill installer                                                                                           |
| `e2e/` Playwright package                                              | Installed from `template-kit/e2e/` when `--database postgres`; add product journeys under `e2e/tests/`                        |
| Full `.github/workflows/*` beyond ci-cd                                | Deploy, security, release — evolve per product                                                                                |

When RozeBud adds new workflows (deploy, Docker publish, etc.), **mirror** them into `template-kit/devops/github-workflows/` as `.template.yml` files and document in [template-kit/MANIFEST.json](../template-kit/MANIFEST.json).

---

## Install

From **this** repo (RozeBud or future GitHub template):

```bash
bun run template:install -- \
  --target ../trampit-monorepo \
  --name "Trampit" \
  --slug trampit \
  --description "Social media scheduling for South African small businesses" \
  --preset trampit.sa \
  --topology split \
  --database convex \
  --apps dashboard,marketing,mobile \
  --ci-branches main,develop \
  --copy-blueprint
```

Dry run:

```bash
bun run template:install:dry-run -- \
  --target ../trampit-monorepo \
  --name Trampit \
  --slug trampit
```

Use `--force` to overwrite files that already exist.

---

## After install checklist

1. **Read** `CONTEXT.md` — preset, DB provider, enabled apps.
2. **Copy specialists** from RozeBud if needed:
   - `.cursor/agents/`, `.cursor/skills/` (api-mastra only if using Mastra/`apps/mcp`)
   - `.cursor/commands/` (omit chat-session if no chat)
3. **Vendor skills:** copy `skills-lock.json` + `.agents/skills/` or reinstall.
4. **Copilot mirrors:** add `.github/instructions/` for rules you use; run `bun run sync:ai-docs`.
5. **Wire `package.json`:** ensure `"sync:ai-docs"`, `"prepare"`, `"lint-staged"` exist (installer patches scripts if `package.json` present). Install Husky deps — see [template-kit/README.md](../template-kit/README.md) § After install.
6. **CI branches:** edit `.github/workflows/ci-cd.yml` if default `main,develop` is wrong.
7. **Postgres E2E:** copy `e2e/.env.example` → primary app `.env.test`; see [docs/testing/e2e-test-database.md](./testing/e2e-test-database.md).
8. **Do not** run `template:install --target .` on RozeBud without `--force` unless you intend to replace live AI docs.

### Domain packages (TE-1 … TE-5)

`template:install` does **not** copy `@repo/projections`, `@repo/knowledge-base`, or `@repo/payments` — those are product code.

After install, either:

1. **Copy live packages** from RozeBud `packages/{projections,knowledge-base,payments}` into your fork (recommended for KB ingest + projections math), then wire app adapters (`web-kb-repository`, `web-kb-ingest-deps`, `webPaymentNetworkAdapter`, projection network adapter).
2. **Use scaffolds** in [`template-kit/packages/`](../template-kit/packages/) as `package.template.json` + README reference while building incrementally.

See [`template-kit/packages/README.md`](../template-kit/packages/README.md).

---

## RozeBud maintainer workflow

When you improve RozeBud devops or generic rules:

1. Change the **live** file (e.g. `.github/workflows/ci-cd.yml`, `docker-compose.yml`).
2. Port intentional template changes to `template-kit/devops/` or `template-kit/cursor/rules/`.
3. Update [template-kit/MANIFEST.json](../template-kit/MANIFEST.json) if files are added/removed.
4. Note in this doc’s changelog (below).

RozeBud-specific rules (`nextjs-server-*` with `apps/web` globs) stay at repo root — they are **not** overwritten by the kit.

---

## CONTEXT.md vs AGENTS.md

| File         | Audience          | Content                                              |
| ------------ | ----------------- | ---------------------------------------------------- |
| `CONTEXT.md` | Agents first read | Preset, DB topology, do/don’t, auth URL notes        |
| `AGENTS.md`  | Cursor index      | Workspaces, commands, rule index, architecture links |

Link both from the top of `AGENTS.md` (template does this automatically).

---

## Subtree / template repo strategies

| Strategy            | When                                                                                                                |
| ------------------- | ------------------------------------------------------------------------------------------------------------------- |
| **GitHub Template** | New org repo includes full `template-kit/`; `template:install` on first clone optional if template repo pre-renders |
| **Install CLI**     | Fork → run `template:install` once (recommended)                                                                    |
| **Git subtree**     | Pull kit updates: `git subtree pull` from template repo into `template-kit/`                                        |

---

## Related

- [docs/manual/](./manual/) — operator manuals (auth, theme, Storybook, Maestro, observability, i18n)
- [docs/scaffold/](./scaffold/) — template repository manifest + branches/CI for new developers
- [docs/deployment/](./deployment/) — DevOps curriculum (Docker, Dokploy, CI/CD)
- [stitch/README.md](../stitch/README.md) · [docs/DESIGN.md](./DESIGN.md) — design contracts
- [docs/architecture/CAPABILITIES.md](./architecture/CAPABILITIES.md) — package tier registry
- [docs/product-architecture-README.md](./product-architecture-README.md) — canonical docs hub (synced from `product-architecture`)
- [docs/ai-instructions-sync.md](./ai-instructions-sync.md) — Cursor ↔ Copilot body sync
- [template-kit/README.md](../template-kit/README.md) — flag reference
- [domain-driven-architecture/README.md](docs/domain-driven-architecture/README.md) — modular DDA hub
- [Domain-Driven Architecture (DDA) blueprint](./architecture/domain-driven-architecture-full.md)
- [14-rozebud-divergences.md](./domain-driven-architecture/14-rozebud-divergences.md) — RozeBud vs template topology
- ConMon forks: [ARCHITECTURE.md](../ARCHITECTURE.md) (canonical tiers)

### Changelog

| Date       | Change                                                                                                                             |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| 2026-07-27 | Dokploy stack: `devops/compose/`, `Dockerfile.app`, GHA ci + deploy workflows; `docs/scaffold/`                                    |
| 2026-07-20 | Platform manuals + CAPABILITIES synced; theme/Storybook/auth-preset/audit/observability scaffolds documented                       |
| 2026-07-12 | Husky + lint-staged quality gate: `eslint.shared.mjs`, `.husky/pre-commit`, `eslint-precommit.mdc`, `docs/quality-gate.md`         |
| 2026-06-23 | E2E Postgres test DB isolation: `template-kit/e2e/`, `docs/testing/`, `testing-e2e` rule, docker init scripts, CI E2E job template |
| 2026-06-21 | Domain package scaffolds synced (KB `./persistence`, web adapter docs); manual copy section added                                  |
| 2026-06-20 | Initial template-kit + install CLI + this doc                                                                                      |
