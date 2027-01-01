# Project Guidelines — ConMon (Asset Conmon Tracker)

> **GitHub Copilot** entry point. Cursor uses [AGENTS.md](../../AGENTS.md). Keep bodies in sync — `bun run sync:ai-docs`.

**Agent context:** [CONTEXT.md](../../CONTEXT.md) · **Blueprint:** [docs/product/system-architecture.md](../../docs/product/system-architecture.md)

## Project Overview

**ConMon** — offline-first flotation plant condition monitoring.

**Database:** `postgres` · **Deploy:** `https://app.mydomain.com` · **Marketing:** `https://mydomain.com` · PowerSync `https://sync.mydomain.com`

## Workspaces

| Path | Package | Role |
|------|---------|------|
| `apps/web` | `web` | Vite PWA |
| `apps/api` | `api` | Express + Better Auth |
| `packages/auth` | `@repo/auth` | email/password, organization, admin |
| `packages/database` | `@repo/database` | Prisma |
| `packages/email` | `@repo/email` | React Email |

## Commands

- `bun install` / `bun dev` / `bun run dev:all` / `bun run lint` / `bun run typecheck` / `bun run build`
- `bun run web:dev` / `bun run api:dev` / `bun run repair:dev`
- `bun run mobile:dev` / `bun run mobile:dev:clear`
- `bun run seed` / `bun run seed:demo` / `bun run seed:sync-passwords` — seed demo users
- `bun run seed:strip-demo` / `seed:admin-only` — remove Manager + Artisan after demo
- `bun run docker:infra:up` — local infra (Postgres :5434, Mailpit :8025, MinIO :9000/:9001, PowerSync :8080); optional LocalStack :4566 when `LOCALSTACK_ENABLED=true`; `bun run aws:local:deploy` for CDK demo — [docs/deployment/localstack-and-aws-local-cdk.md](../../docs/deployment/localstack-and-aws-local-cdk.md); `docker:infra:down` / `docker:infra:verify`; port conflicts → [compose/README.md](../../compose/README.md)
- `bun run db:migrate` — apply migrations (`docker:infra:post-migrate` after schema changes for PowerSync)
- `bun run email:dev`
- `bun run sync:ai-docs`

## Architecture

- Auth in `@repo/auth` only — email/password + organization + admin (no better-invite)
- Email: `noreply@mydomain.com` via React Email + Nodemailer
- Light theme default; System / Light / Dark toggle
- **Phased delivery:** [docs/product/project-implementation-plan.md](../../docs/product/project-implementation-plan.md) — primary dev checklist (numbered tasks, API contracts, routes); update status icons when completing work
- **Feature ADRs:** [plans/](../../plans/) — create `plans/<slug>/` when locking decisions
- [docs/product/deployment.md](../../docs/product/deployment.md)
- Forms: React Hook Form + Zod in `@repo/domain-*` packages; multi-step web flows use **Formity** (`@formity/react` in `apps/web`) — [docs/manual/19-multi-step-forms.md](../../docs/manual/19-multi-step-forms.md)
