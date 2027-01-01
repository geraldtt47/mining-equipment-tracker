# 18 — Template repository scaffold

## Definition

A **template repository** is a stripped DDA monorepo you reuse to spawn new products: same docs, agents, `compose/`/`docker/` deploy shape, and CI branch model—without RozeBud product code.

## Simple analogy

A blank apartment with plumbing and electricity already inspected; you only bring furniture (`packages/<product>-core`, app UIs).

> **ConMon:** Product already bootstrapped with `packages/domains/*` — see [20-conmon-reference-layout.md](./20-conmon-reference-layout.md). This module is for **new template repositories**, not day-to-day ConMon work.

## Template default

| Phase                  | Action                                                    | Doc                                                                                                          |
| ---------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Collect from reference | Copy docs, DDA, `template-kit`, platform packages         | [docs/scaffold/template-repository-and-new-monorepo.md](../scaffold/template-repository-and-new-monorepo.md) |
| Normalize              | Add `compose/`, `docker/`, `.dockerignore`, GHA workflows | `template-kit/devops/` + `template:install`                                                                  |
| New product            | `bun run template:install --target …`                     | [13-scaffold-template-kit.md](./13-scaffold-template-kit.md), [template-kit.md](../template-kit.md)          |
| Onboard devs           | Three branches + CI + Dokploy                             | [branches-ci-and-environments.md](../scaffold/branches-ci-and-environments.md)                               |

**Branches:** `development` (integrate) → `staging` (deploy QA) → `main` (production). CI on all three; deploy webhooks only on `staging` and `main`.

**Helpdesk reference:** `helpdesk-app/compose`, `helpdesk-app/docker`, `helpdesk-app/.github/workflows` — same patterns vendored in `template-kit/devops/`.

## Checklist

- [ ] `docs/scaffold/` and `docs/deployment/` guides + `compose/` present in template repo
- [ ] `template:install` with `--ci-branches main,staging,development`
- [ ] GitHub Environments `staging` + `production` with `DOKPLOY_WEBHOOK_URL`
- [ ] Two Dokploy Compose apps (staging branch vs main branch)

## Related

- [12-docker-compose-deploy.md](./12-docker-compose-deploy.md)
- [13-scaffold-template-kit.md](./13-scaffold-template-kit.md)
- [19-product-documentation-and-plans.md](./19-product-documentation-and-plans.md)
- [compose/README.md](../../compose/README.md)

> Product-specific deploy notes (helpdesk landing, mobile, desktop) will extend this module as those apps ship.
