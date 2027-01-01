# Domain-Driven Architecture (DDA) — modular hub

Learning-oriented guide for **shipping new SaaS products** from the portable startup template. Use this hub for day-to-day architecture updates; the full historical spec remains in [domain-driven-architecture-full.md](../architecture/domain-driven-architecture-full.md).

> **ConMon (this checkout):** Dependency tiers and domain inventory are authoritative in [ARCHITECTURE.md](../../ARCHITECTURE.md). Product runtime (PowerSync, roles, deploy) → [system-architecture.md](../product/system-architecture.md). Hub summary → [20-conmon-reference-layout.md](./20-conmon-reference-layout.md). This repository uses **split Vite + Express**, not RozeBud’s Next monolith ([14-rozebud-divergences.md](./14-rozebud-divergences.md)).

## Who this is for

- **New product forks** — scaffold from template-kit, adopt split topology (`apps/dashboard`, `apps/marketing`, …)
- **Operators** — procedures in [docs/manual/](../manual/) and [docs/deployment/](../deployment/)
- **Coding agents** — follow learning path + quality gate ([07-development-quality-gate.md](./07-development-quality-gate.md))
- **Optional reference product** — RozeBud dogfoods golden packages; see [14-rozebud-divergences.md](./14-rozebud-divergences.md) (not required for new forks)

## Documentation layers

| Layer                     | Location                                                                                 | Role                                              |
| ------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------- |
| **Vision**                | [docs/architecture/](../architecture/)                                                   | CAPABILITIES, DDA-STARTUP, DDA-ENTERPRISE         |
| **This hub**              | `docs/domain-driven-architecture/*`                                                      | Architecture what/why, glossary, connections      |
| **Operator manual**       | [docs/manual/](../manual/)                                                               | How-to (Stitch, Storybook, Maestro, auth presets) |
| **Deployment curriculum** | [docs/deployment/](../deployment/)                                                       | Docker, Dokploy, CI/CD, local multi-project DB    |
| **Design contracts**      | [docs/DESIGN.md](../DESIGN.md), [stitch/](../../stitch/), [docs/stitch/](../../stitch/)  | Tokens → Stitch → implementation                  |
| **Feature plans**         | [plans/](../../plans/)                                                                   | Phased rollout (marketing Payload, billing, …)    |
| **Full monolith**         | [domain-driven-architecture-full.md](../architecture/domain-driven-architecture-full.md) | Long-form anatomy until fully extracted           |
| **Product-architecture**  | External repo + `bun run docs:publish`                                                   | Canonical publish target for template releases    |

## Master learning path (recommended order)

1. [docs/architecture/DDA-STARTUP.md](../architecture/DDA-STARTUP.md) — one-page blueprint
2. Hub modules **00 → 20** (table below; skip [14](./14-rozebud-divergences.md) if you are only on ConMon)
3. [docs/manual/00-getting-started.md](../manual/00-getting-started.md) — procedures index
4. [docs/deployment/README.md](../deployment/README.md) — DevOps lessons
5. [plans/](../../plans/) — when implementing a specific feature

## Hub learning path

| #   | Module                                                               | Outcome                                               |
| --- | -------------------------------------------------------------------- | ----------------------------------------------------- |
| 0   | [Glossary](./00-glossary.md)                                         | Terms and concept map                                 |
| 1   | [Mental model](./01-mental-model.md)                                 | Apps as skins, four tiers (ConMon), when to read what |
| 2   | [Folder topology](./02-folder-topology.md)                           | Full `apps/` + `packages/` tree                       |
| 3   | [Apps catalog](./03-apps-catalog.md)                                 | Role of each deployable (incl. Payload marketing)     |
| 4   | [AI, RAG & Mastra](./04-packages-ai-and-rag.md)                      | Shared packages vs `apps/*/mastra` runtime            |
| 5   | [Provider switches](./05-provider-switches.md)                       | Exclusive vs parallel env switches                    |
| 6   | [Postgres multi-database](./06-postgres-multi-database.md)           | pgvector, Prisma vs Payload Drizzle, Mastra per DB    |
| 7   | [Development quality gate](./07-development-quality-gate.md)         | Husky, ESLint, DDA boundaries                         |
| 8   | [Auth, tenancy & billing](./08-auth-tenancy-billing.md)              | `@repo/auth` presets, billing tracks                  |
| 9   | [Design system & Stitch](./09-design-system-stitch.md)               | Theme → UI → Storybook → apps                         |
| 10  | [Observability & audit](./10-observability-audit.md)                 | Logs, OTel, Langfuse, audit                           |
| 11  | [Testing pyramid](./11-testing-pyramid.md)                           | Unit, component, E2E, Maestro                         |
| 12  | [Docker & deploy index](./12-docker-compose-deploy.md)               | Links to deployment curriculum                        |
| 13  | [Scaffold & portable kit](./13-scaffold-template-kit.md)             | New repo bootstrap, template-kit                      |
| 14  | [RozeBud divergences](./14-rozebud-divergences.md)                   | Optional reference product                            |
| 15  | [Maintaining this docs](./15-maintaining-this-docs.md)               | Update workflow                                       |
| 16  | [Perceived performance](./16-perceived-performance-and-data-sync.md) | Snappy UX without reactive DB                         |
| 17  | [Internationalization](./17-internationalization.md)                 | `@repo/i18n`, locales, deploy default                 |
| 18  | [Template repository scaffold](./18-template-repository-scaffold.md) | Fork manifest, compose/docker, branches/CI            |
| 19  | [Product docs & plans](./19-product-documentation-and-plans.md)      | `docs/product/` vs `plans/` vs DDA hub                |
| 20  | [ConMon reference layout](./20-conmon-reference-layout.md)           | **This repo** — defer to `ARCHITECTURE.md`            |

## Add capability mid-project

| Need                           | Start here                                                                       | Then                                                                                                                    |
| ------------------------------ | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| New repo / template fork       | [18-template-repository-scaffold.md](./18-template-repository-scaffold.md)       | [scaffold/](../scaffold/), [template-kit.md](../template-kit.md)                                                        |
| Product brief / phased roadmap | [19-product-documentation-and-plans.md](./19-product-documentation-and-plans.md) | [product README](../product/README.md), [plans/](../../plans/)                                                          |
| i18n / new locale              | [17-internationalization.md](./17-internationalization.md)                       | [i18n-playbook.md](../i18n-playbook.md), [docs/manual/12-internationalization.md](../manual/12-internationalization.md) |
| Knowledge base / RAG           | [04-packages-ai-and-rag.md](./04-packages-ai-and-rag.md)                         | ConMon: Mastra in `apps/api` (no `packages/knowledge-base` in MVP)                                                      |
| Marketing site + shop          | [03-apps-catalog.md](./03-apps-catalog.md)                                       | [plans/marketing-payload/](../../plans/marketing-payload/)                                                              |
| Auth / billing change          | [08-auth-tenancy-billing.md](./08-auth-tenancy-billing.md)                       | [docs/manual/04-auth-presets.md](../manual/04-auth-presets.md)                                                          |
| Design refresh                 | [09-design-system-stitch.md](./09-design-system-stitch.md)                       | [docs/DESIGN.md](../DESIGN.md), [stitch/README.md](../../stitch/README.md)                                              |
| Deploy to VPS                  | [12-docker-compose-deploy.md](./12-docker-compose-deploy.md)                     | [docs/deployment/](../deployment/)                                                                                      |

## Quick links

- [DDA-STARTUP.md](../architecture/DDA-STARTUP.md) — startup blueprint
- [template-kit.md](../template-kit.md) — fork installer
- [20-conmon-reference-layout.md](./20-conmon-reference-layout.md) — ConMon layout (this repo)
- [14-rozebud-divergences.md](./14-rozebud-divergences.md) — RozeBud vs template (optional; not ConMon)

## Pedagogical template

Major sections use: **Definition** → **Simple analogy** → **Template default** → **Optional reference product** → **Diagram** → **Checklist** → **Related links** (same pattern as [docs/deployment/](../deployment/README.md)).
