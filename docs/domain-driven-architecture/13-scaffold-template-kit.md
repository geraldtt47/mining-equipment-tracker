# 13 — Scaffold and portable kit

## Definition

**Portable kit** = files you copy into a new repo to get DDA conventions, agents, docs, and Docker without RozeBud-specific product code.

## Simple analogy

Moving truck checklist: same furniture layout in the new house.

> **ConMon:** This repo is already a product checkout — use [20-conmon-reference-layout.md](./20-conmon-reference-layout.md) instead of `template:install` for layout. Scaffold modules apply when **forking** the template.

## Copy into a new product repo

| Item                                                   | Purpose                                                                                                 |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| `.cursor/`                                             | Rules, agents, skills, commands                                                                         |
| `docs/domain-driven-architecture/`                     | Architecture hub                                                                                        |
| `docs/architecture/domain-driven-architecture-full.md` | Full spec / archive                                                                                     |
| `template-kit/`                                        | `template:install` sources                                                                              |
| `docs/architecture/`                                   | Vision (CAPABILITIES, DDA-STARTUP)                                                                      |
| `docs/manual/`                                         | Procedures                                                                                              |
| `docs/deployment/`                                     | DevOps lessons                                                                                          |
| `docs/product/`                                        | Whole-product summary, scope, stack, flows, master implementation plan (from `template:install`)        |
| `plans/`                                               | Per-feature epics; see [19-product-documentation-and-plans.md](./19-product-documentation-and-plans.md) |
| `stitch/` + `docs/stitch/`                             | Design contracts                                                                                        |
| Root ESLint + Husky + `package.json` scripts pattern   | Quality gate                                                                                            |

Or run from template monorepo:

```bash
bun run template:install -- --target ../your-product --name "Your Product" --slug your-product --database postgres --apps dashboard,api,mobile --ci-branches main,staging,development --copy-blueprint
```

Full manifest and phases: [docs/scaffold/template-repository-and-new-monorepo.md](../scaffold/template-repository-and-new-monorepo.md). Branches and CI: [docs/scaffold/branches-ci-and-environments.md](../scaffold/branches-ci-and-environments.md).

## First commands (Postgres template)

```bash
bun install
docker compose up -d
bun run theme:build
bun run db:migrate   # when DATABASE_PROVIDER=postgres
bun dev
```

Copy [docs/DESIGN.md](../DESIGN.md) from [template-kit/templates/DESIGN.md.template](../template-kit/templates/DESIGN.md.template) (hub). After `bun run theme:build`, fill inlined token tables in [stitch/mobile/DESIGN.md](../../stitch/mobile/DESIGN.md).

## Preset

Set `DATABASE_PROVIDER`, auth URL, payment keys per [08-auth-tenancy-billing.md](./08-auth-tenancy-billing.md) and preset file in `presets/`.

For market locale, set `DEFAULT_LOCALE` / `NEXT_PUBLIC_DEFAULT_LOCALE` / `EXPO_PUBLIC_DEFAULT_LOCALE` per [17-internationalization.md](./17-internationalization.md).

## Checklist

- [ ] `enabledApps` matches topology (dashboard, api, marketing, mobile, …)
- [ ] `.env` never committed; use `.env.example`
- [ ] Link hub README in new product `AGENTS.md`
- [ ] Fill `docs/product/*.md` and add epics under `plans/`

## Related

- [19-product-documentation-and-plans.md](./19-product-documentation-and-plans.md)
- [template-kit.md](../template-kit.md)
- [07-development-quality-gate.md](./07-development-quality-gate.md)
- [12-docker-compose-deploy.md](./12-docker-compose-deploy.md)
