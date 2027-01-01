# 14 — RozeBud divergences

## Definition

**RozeBud** is the reference product that dogfoods golden packages. The **template** targets split topology and portable forks. This module documents what differs today and what each side should borrow.

## Divergence table

| Area             | Template target                | RozeBud today                           | Borrow direction                            |
| ---------------- | ------------------------------ | --------------------------------------- | ------------------------------------------- |
| Product shell    | `apps/dashboard` (Vite)        | `apps/web` (Next.js monolith)           | RozeBud → split on Track B                  |
| Marketing        | `apps/marketing` (Payload)     | Not scaffolded                          | DDA plan → RozeBud MP-0…                    |
| Mobile structure | Expo + `@repo/ui-mobile`       | `apps/mobile` scaffold                  | DDA mobile rules → RozeBud                  |
| Golden packages  | Optional                       | `projections`, `knowledge-base` live    | RozeBud → template `template-kit/packages/` |
| Auth tenancy     | Preset-driven (single/org)     | Single-tenant, `domain-payments`        | RozeBud stays single-tenant                 |
| Schemas          | Co-locate in domain packages   | `@repo/schemas` / `@repo/types` hybrid  | Documented exception                        |
| Database in apps | Forbidden                      | `@repo/database` in `apps/web` (legacy) | Migrate to headless                         |
| Storybook        | `apps/storybook` + native stub | Both present                            | Aligned                                     |
| Mastra           | Per-app under `apps/*/mastra`  | `apps/web/mastra` only                  | Add `apps/marketing/mastra` (MP-8)          |
| Billing          | `@repo/payments` presets       | Paystack default                        | Aligned                                     |

## Budget-monolith exception

`apps/web` is intentional for RozeBud: Next.js hosts UI, `/api/*`, and Mastra in one deploy. Cheaper ops; ESLint and migration plan acknowledge the exception until split topology (not used in ConMon — see [20-conmon-reference-layout.md](./20-conmon-reference-layout.md)).

## What forks should copy from RozeBud

- `@repo/payments` headless patterns and webhook handlers
- `@repo/knowledge-base` ingest ports and pgvector setup
- `@repo/projections` admin modeling
- `@repo/theme` token pipeline and Storybook catalog
- E2E test DB isolation runbook

## What RozeBud should copy from template

- Split `apps/dashboard` + `apps/marketing` topology
- ESLint boundary: no `@repo/database` in apps
- Payload marketing app per [plans/marketing-payload/](../../plans/marketing-payload/)
- Mobile `@repo/ui-mobile` when package ships

## Checklist

- [ ] New RozeBud features extract to packages when reusable
- [ ] Template-kit updated when golden module APIs stabilize
- [ ] Document new divergences here before they become tribal knowledge

## Related

- [20-conmon-reference-layout.md](./20-conmon-reference-layout.md) — ConMon (this repo)
- [template-extraction-plan.md](../template-extraction-plan.md)
- [01-mental-model.md](./01-mental-model.md)
