# 01 — Mental model

## Definition

**Domain-Driven Architecture (DDA)** treats a SaaS monorepo as three cooperating layers: **apps** (presentation), **packages** (domain + platform), and **presets + env** (topology and infrastructure). Business rules live in packages; apps mount HTTP and render UI.

## Simple analogy

Think of a restaurant chain:

- **Packages** = recipes, suppliers, pricing rules (shared kitchen manual)
- **Apps** = storefront, delivery app, kiosk (different skins, same kitchen)
- **Preset** = which locations open and which menu they run
- **Env secrets** = which payment processor and storage vendor are wired today

## RozeBud today vs template

| Layer           | Template                   | RozeBud                                                              |
| --------------- | -------------------------- | -------------------------------------------------------------------- |
| Product shell   | `apps/dashboard` (Vite)    | `apps/web` (Next.js monolith)                                        |
| Marketing       | `apps/marketing` (Payload) | Planned — [plans/marketing-payload/](../../plans/marketing-payload/) |
| Domain packages | Scaffolded per product     | Golden modules dogfooded (`projections`, `knowledge-base`)           |
| Data in apps    | Forbidden (ESLint)         | Legacy `@repo/database` in `apps/web` during migration               |

## Three package tiers

```mermaid
flowchart TB
  subgraph tier1 [Tier 1 — Platform]
    Auth[auth]
    Payments[payments]
    Theme[theme]
    Database[database]
  end
  subgraph tier2 [Tier 2 — Golden optional]
    Projections[projections]
    KB[knowledge-base]
  end
  subgraph tier3 [Tier 3 — Product]
    Core[product-core]
  end
  Core --> tier2
  Core --> tier1
  tier2 --> tier1
```

**Rule:** Product may import platform; platform never imports product. No cross-product imports.

## ConMon (four tiers)

This checkout adds **features** and splits **domains** from platform. Authoritative spec: [ARCHITECTURE.md](../../ARCHITECTURE.md).

| Tier       | Path                            | ConMon                                             |
| ---------- | ------------------------------- | -------------------------------------------------- |
| 1 Apps     | `apps/*`                        | `web`, `api`, `mobile`, `marketing`, storybooks    |
| 2 Features | `packages/features/*/*`         | `@repo/feature-web-assignments` (first extraction) |
| 3 Domains  | `packages/domains/*`            | Five `@repo/domain-*` + `@repo/shared`             |
| 4 Platform | `packages/{ui,auth,database,…}` | Prisma, Better Auth, UI kits                       |

Most MVP UI still lives in `apps/web/src`; feature packages grow over time ([20-conmon-reference-layout.md](./20-conmon-reference-layout.md)).

## When to read what

| Question                           | Read first                                                                                                          |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| What does this term mean?          | [00-glossary.md](./00-glossary.md)                                                                                  |
| Where does code live?              | [02-folder-topology.md](./02-folder-topology.md)                                                                    |
| What does each app do?             | [03-apps-catalog.md](./03-apps-catalog.md)                                                                          |
| How do I switch Sentry vs Grafana? | [05-provider-switches.md](./05-provider-switches.md)                                                                |
| Prisma vs Payload DB split?        | [06-postgres-multi-database.md](./06-postgres-multi-database.md)                                                    |
| How do I run Stitch / Storybook?   | [docs/manual/](../manual/) · [stitch/README.md](../../stitch/README.md)                                             |
| How do I deploy to VPS?            | [docs/deployment/README.md](../deployment/README.md) · [12-docker-compose-deploy.md](./12-docker-compose-deploy.md) |
| How do we ship marketing Payload?  | [plans/marketing-payload/](../../plans/marketing-payload/)                                                          |
| Full historical spec               | [domain-driven-architecture-full.md](../architecture/domain-driven-architecture-full.md)                            |

## Product-architecture publish flow

RozeBud maintains the template in-repo. Releases sync to the external `product-architecture` repo via `bun run docs:publish` (see [product-architecture-README.md](../product-architecture-README.md)). Future: map `domain-driven-architecture/` into `product-architecture/blueprints/dda/`.

## Checklist

- [ ] New feature logic goes in a package, not an app
- [ ] Cross-cutting API contracts in `@repo/shared` or owning `@repo/domain-*` (ConMon); no `@repo/schemas` dumpster
- [ ] Preset file declares topology; env selects providers
- [ ] RozeBud-specific coaching/Mastra docs stay out of bare template installs

## Related

- [README.md](./README.md) — learning path
- [14-rozebud-divergences.md](./14-rozebud-divergences.md)
- [20-conmon-reference-layout.md](./20-conmon-reference-layout.md)
