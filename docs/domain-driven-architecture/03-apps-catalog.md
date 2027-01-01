# 03 — Apps catalog

## Definition

Each folder under `apps/` is a **deployable or dev-only shell**. Apps consume `@repo/*` packages and mount HTTP; they do not own domain schemas.

## ConMon (this checkout)

| App                                   | Stack                | Role                                        |
| ------------------------------------- | -------------------- | ------------------------------------------- |
| `apps/web`                            | Vite PWA + PowerSync | **Primary MVP** — offline inspection        |
| `apps/api`                            | Express              | REST, Better Auth, uploads, pg-boss, Mastra |
| `apps/marketing`                      | Next.js              | Marketing landing (no Payload CMS)          |
| `apps/mobile`                         | Expo                 | Phase 7+ scaffold                           |
| `apps/storybook` / `storybook-native` | Storybook            | UI catalogs                                 |

Not used here: `apps/dashboard` (template default), Next.js budget-monolith `apps/web` (RozeBud pattern). Details: [20-conmon-reference-layout.md](./20-conmon-reference-layout.md).

## App roles

| App                     | Stack                | Role                                        | Template             | RozeBud                               |
| ----------------------- | -------------------- | ------------------------------------------- | -------------------- | ------------------------------------- |
| `apps/dashboard`        | React + Vite         | Authenticated product UI                    | Default shell        | —                                     |
| `apps/web`              | Next.js 15           | Budget-monolith product + API               | Not in bare template | **Primary**                           |
| `apps/marketing`        | Next.js + Payload v3 | SEO, blog, shop, CMS admin                  | Optional             | Planned                               |
| `apps/mobile`           | Expo + RN            | iOS / Android                               | Optional             | Scaffold                              |
| `apps/desktop`          | Tauri + Vite         | Desktop shell sharing `@repo/ui`            | Optional             | —                                     |
| `apps/api`              | Hono on Bun          | REST/OpenAPI (`postgres` / `mongodb`)       | When split API       | —                                     |
| `apps/storybook`        | Storybook 8          | Web UI catalog (`@repo/storybook`)          | Dev catalog          | **Active** — `:6006`                  |
| `apps/storybook-native` | RN Storybook         | Mobile component catalog stub               | Dev catalog          | **Active** — awaits `@repo/ui-mobile` |
| `apps/cli`              | Commander.js         | Migrations, seeds, ops                      | Optional             | —                                     |
| `apps/mcp`              | MCP server           | Exposes `packages/ai` / Mastra tools        | Optional             | —                                     |
| `apps/feedback`         | Next.js thin         | Public roadmap — domain in `@repo/feedback` | Optional             | —                                     |
| `apps/docs`             | Fumadocs             | Product documentation site                  | Optional             | —                                     |
| `apps/mail-preview`     | Next.js dev          | React Email template previews               | Dev only             | **Active** at `/mail-preview`         |

## Storybook apps

### `apps/storybook` (web)

- Package: `@repo/storybook`
- Catalogs `@repo/ui` + `@repo/theme` (lyra / nova / luma)
- Dev: `bun run theme:build` then `bun run --filter=@repo/storybook dev` → **http://localhost:6006**
- Optional: Chromatic — [docs/manual/06-storybook-chromatic.md](../manual/06-storybook-chromatic.md)

### `apps/storybook-native` (mobile)

- Stub until `@repo/ui-mobile` ships
- Same token pipeline as web; Uniwind / RN Reusables pattern
- Do not import DOM components from `@repo/ui`

## RozeBud `apps/web` exception

`apps/web` is the **budget-monolith** reference in the **template/RozeBud** story: Next.js hosts UI + `/api/*` + Mastra. **ConMon** uses split **Vite `apps/web` + Express `apps/api`** instead — see [20-conmon-reference-layout.md](./20-conmon-reference-layout.md). Template forks should prefer `apps/dashboard` + `apps/api`.

## Marketing app (`apps/marketing` — Payload CMS v3)

When enabled in preset `enabledApps`:

| Concern       | Rule                                                                                                                                         |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| **CMS**       | Payload v3 — collections, blog, ecommerce (`@payloadcms/plugin-ecommerce`)                                                                   |
| **Database**  | Separate `*_marketing` on same Postgres host — `MARKETING_DATABASE_URL`; Payload Drizzle migrations **only** in `apps/marketing/migrations/` |
| **Public UI** | Storefront/blog routes use `@repo/ui` + `@repo/theme`                                                                                        |
| **Admin UI**  | Payload `/admin` — keep Payload default admin; do not force Lyra on admin                                                                    |
| **Auth**      | Hybrid: Better Auth at `/api/auth/*` for shoppers; Payload users = CMS editors only                                                          |
| **Payments**  | Custom Payload `PaymentAdapter` → `@repo/payments` (not Stripe-only default)                                                                 |
| **Storage**   | `@payloadcms/storage-s3` → shared MinIO/S3                                                                                                   |
| **AI**        | pgvector on marketing DB; Mastra `apps/marketing/mastra` (MP-8) — separate from product KB                                                   |

Canonical: [plans/marketing-payload/architecture.md](../../plans/marketing-payload/architecture.md), [06-postgres-multi-database.md](./06-postgres-multi-database.md).

## Checklist

- [ ] App listed in preset `enabledApps`
- [ ] No Prisma / Convex client imports in app source (ESLint)
- [ ] Storybook built before visual QA on shared components
- [ ] `OTEL_SERVICE_NAME` unique per deployable app

## Related

- [02-folder-topology.md](./02-folder-topology.md)
- [09-design-system-stitch.md](./09-design-system-stitch.md)
- [14-rozebud-divergences.md](./14-rozebud-divergences.md)
