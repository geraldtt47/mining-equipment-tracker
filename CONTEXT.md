# ConMon — agent context

Short-lived **orientation** for AI coding agents. Update when preset, apps, or database provider changes.

**Dependency tiers:** [ARCHITECTURE.md](ARCHITECTURE.md) (canonical) · **Runtime/product:** [docs/product/system-architecture.md](docs/product/system-architecture.md)

## Identity

| Field               | Value                                                                                                                                         |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| **Product**         | ConMon (Condition Monitoring)                                                                                                                 |
| **Repo**            | Asset Conmon Tracker                                                                                                                          |
| **Slug**            | `asset-conmon-tracker`                                                                                                                        |
| **Production URL**  | Marketing `https://mydomain.com` · App `https://app.mydomain.com` · PowerSync `https://sync.mydomain.com` |
| **Development URL** | Local (`bun dev`, `localhost:5173` / `:3000`) — no hosted dev stack for now                                                                   |
| **Preset**          | `default`                                                                                                                                     |
| **Topology**        | `split`                                                                                                                                       |
| **Database**        | `postgres` (PostgreSQL 16 + pgvector)                                                                                                         |

## Enabled apps

| App     | Path          | Package        |
| ------- | ------------- | -------------- |
| Web PWA | `apps/web`    | `web`          |
| API     | `apps/api`    | `api`          |
| Mobile  | `apps/mobile` | `@repo/mobile` |

## Shared packages

| Package          | Role                                              |
| ---------------- | ------------------------------------------------- |
| `@repo/auth`     | Better Auth — email/password, organization, admin |
| `@repo/database` | Prisma                                            |
| `@repo/email`    | React Email templates + render helpers            |
| `@repo/ui`       | Web UI (shadcn + **Radix UI** primitives)         |
| `@repo/theme`    | Design tokens                                     |
| `@repo/shared`   | HTTP (`fetch`), React Query provider, shared Zod  |
| `@repo/domain-*` | DDD domains under `packages/domains/*`            |

## Backend shape

- **Express** in `apps/api` — Better Auth at `/api/auth/*`, health at `/api/health`
- **Single origin in production** — API + PWA on port 3000
- **Email:** Nodemailer + `@repo/email`; prod SMTP `mail.mydomain.com:465`

## Local dev

```bash
bun install
bun run docker:infra:up   # Postgres :5434, Mailpit :8025, MinIO :9000/:9001, PowerSync :8080; optional LocalStack :4566 (LOCALSTACK_ENABLED) — compose/README.md, docs/deployment/localstack-and-aws-local-cdk.md
bun run db:migrate
bun run seed
bun dev                # API :3000, web :5173
bun run dev:all        # every workspace with dev (mobile, Storybook, email, …)
bun run email:dev      # :3001
```

## Seed users (defaults)

| Role    | Email               | Password    |
| ------- | ------------------- | ----------- |
| Admin   | admin@admin.com     | password123 |
| Manager | manager@manager.com | password123 |
| Artisan | artisan@artisan.com | password123 |

`bun run seed:admin-only` removes Manager + Artisan (`seed:strip-demo` alias).

## Testing

Web: Vitest + Playwright (`conmon_test`). API/core: `bun:test`. Mobile: Jest (`jest-expo`) in CI; Maestro (`bun run mobile:maestro`) for native journeys — [docs/testing/mobile-unit-testing.md](docs/testing/mobile-unit-testing.md).

## Docs index

- [docs/architecture/monorepo-architectural-audit.md](docs/architecture/monorepo-architectural-audit.md) — Bun/Turborepo monorepo audit (external review)
- [docs/product/project-implementation-plan.md](docs/product/project-implementation-plan.md) — **master executable plan** (phases 0–7, API contracts, routes)
- [docs/product/system-architecture.md](docs/product/system-architecture.md)
- [docs/product/deployment.md](docs/product/deployment.md)
- [plans/README.md](plans/README.md) — feature epic ADRs
- [AGENTS.md](AGENTS.md)
