# Project Guidelines — ConMon (Asset Conmon Tracker)

> **Cursor** reads this file automatically. **GitHub Copilot** uses [`.github/copilot-instructions.md`](.github/copilot-instructions.md). After edits to paired files, run `bun run sync:ai-docs`. See [docs/ai-instructions-sync.md](docs/ai-instructions-sync.md).

**Agent context:** [CONTEXT.md](CONTEXT.md) · **Extended map:** [docs/agents-reference.md](docs/agents-reference.md) · **Design:** [docs/DESIGN.md](docs/DESIGN.md) · **ConMon blueprint:** [docs/product/system-architecture.md](docs/product/system-architecture.md)

## Project Overview

**ConMon** — offline-first flotation plant condition monitoring for mining maintenance.

**Preset:** `default` · **Topology:** `split` · **Database:** `postgres` (PostgreSQL + pgvector)

**Deploy:** Marketing `https://mydomain.com` · App `https://app.mydomain.com` · PowerSync `https://sync.mydomain.com` (see [docs/product/deployment.md](docs/product/deployment.md))

## Workspaces

| Path                    | Package           | Role                                                           |
| ----------------------- | ----------------- | -------------------------------------------------------------- |
| `apps/web`              | `web`             | Vite PWA (primary MVP surface)                                 |
| `apps/api`              | `api`             | Express API + Better Auth mount                                |
| `packages/auth`         | `@repo/auth`      | Better Auth (email/password, organization, admin)              |
| `packages/database`     | `@repo/database`  | Prisma schema + migrations                                     |
| `packages/email`        | `@repo/email`     | React Email templates                                          |
| `apps/mobile`           | `@repo/mobile`    | Expo / React Native (Phase 7+)                                 |
| `packages/ui`           | `@repo/ui`        | Web/desktop UI primitives                                      |
| `packages/ui-mobile`    | `@repo/ui-mobile` | Mobile UI primitives (Uniwind)                                 |
| `packages/theme`        | `@repo/theme`     | Design tokens                                                  |
| `packages/shared`       | `@repo/shared`    | Cross-cutting HTTP (`fetch`), React Query provider, shared Zod |
| `packages/domains/*`    | `@repo/domain-*`  | DDD domains: schemas, services, `./api` hooks, `./offline`     |
| `packages/features/*/*` | `@repo/feature-*` | Web/mobile feature widgets (presentation)                      |

## Commands

- `bun install` — install dependencies
- `bun run docker:infra:up` — local infra (Postgres **:5434**, Mailpit :8025, MinIO :9000/:9001, PowerSync :8080); optional LocalStack **:4566** when `LOCALSTACK_ENABLED=true`; `bun run aws:local:deploy` for CDK demo — [docs/deployment/localstack-and-aws-local-cdk.md](docs/deployment/localstack-and-aws-local-cdk.md); `docker:infra:down` / `docker:infra:verify`; port conflicts → [compose/README.md](compose/README.md)
- `bun run db:migrate` — apply migrations (`docker:infra:post-migrate` after schema changes for PowerSync)
- `bun run seed` / `bun run seed:demo` / `bun run seed:sync-passwords` — seed demo users
- `bun run seed:strip-demo` / `seed:admin-only` — remove Manager + Artisan after demo
- `bun run email:dev` — React Email preview (:3001)
- `bun dev` — web + API (Vite `:5173`, Express `:3000`)
- `bun run dev:all` — every workspace with a `dev` script (mobile, Storybook, email, etc.)
- `bun run web:dev` / `bun run api:dev` — one app only
- `bun run repair:dev` — rebuild workspace `node_modules`, kill dev ports, restart `dev`
- `bun run mobile:dev` — mobile only
- `bun run mobile:dev:clear` — Expo dev client with Metro cache cleared (`-c`)
- `bun run storybook:dev` / `bun run storybook-native:dev` — component catalogs
- `bun run theme:build` / `bun run theme:set -- vega` — design tokens
- `bun run ci:local` — mirror CI validate + unit tests before merge to `master` ([docs/testing/ci-local.md](docs/testing/ci-local.md))
- `bun run ci:local:full` — full monorepo lint/typecheck/build/test (slower)
- `bun run lint:fast` — whole-repo Oxlint + Oxfmt check (CI fast gate)
- `bun run lint` / `bun run lint:eslint` / `bun run format:check` / `bun run typecheck` / `bun run build`
- `bun run test` / `bun run test:unit` — unit + component tests (Turbo); web Vitest, mobile Jest (`jest-expo`), API/core `bun:test`; Maestro via `bun run mobile:maestro` (not PR CI)
- `bun run e2e:db:setup` / `bun run e2e:db:reset` — Playwright test DB (`conmon_test`)
- `bun run rag:eval` / `bun run rag:eval:mock` / `bun run rag:eval:report` — local RAG quality harness (`eval/rag/`; live run needs vectorized mining demo + API keys); see [docs/testing/rag-evaluation.md](docs/testing/rag-evaluation.md)
- `bun run sync:ai-docs` — verify Cursor ↔ Copilot instruction parity

## Architecture essentials

- **Monorepo tiers (dependencies):** [ARCHITECTURE.md](ARCHITECTURE.md) — apps → features → domains → platform
- **Codebase inventory (where to edit):** [docs/codebase/README.md](docs/codebase/README.md) — after architecture docs when exploring unfamiliar folders or entry points
- **Product docs:** [docs/product/](docs/product/) — start with [system-architecture.md](docs/product/system-architecture.md)
- **Deployment:** [docs/product/deployment.md](docs/product/deployment.md)
- **Phased delivery:** [docs/product/project-implementation-plan.md](docs/product/project-implementation-plan.md) — **primary dev checklist** (numbered tasks, API contracts, web routes, role matrix); update ✅/⚠️/❌ when completing work
- **Feature ADRs:** [plans/](plans/) — create `plans/<slug>/` when locking decisions; link from master plan
- **Auth:** email/password + organization + admin plugins in `@repo/auth` (no `better-invite`)
- **Email:** `noreply@mydomain.com` via Nodemailer + React Email
- **Theme:** light default; System / Light / Dark toggle
- **Apps are presentation-only:** no `@repo/prisma`, `convex/react`, or direct DB in `apps/*`

## Code style

Follow `.cursor/rules/` (`code-standards.mdc`, `eslint-precommit.mdc`, `dda-architecture.mdc`). Pre-commit runs Oxlint + Oxfmt via lint-staged; pre-push runs `lint:pre-push` (full `lint:fast` on `master` / `main`, scoped checks on `development`). CI runs `lint:eslint` and `format:check` with `--max-warnings=0` on ESLint. Production deploy: merge to **`master`** → CI → GHCR image → Dokploy pull ([docs/deployment/ghcr-dokploy-deploy.md](docs/deployment/ghcr-dokploy-deploy.md)).

- TypeScript strict mode.
- Tailwind CSS v4 + shadcn/ui in `packages/ui` and `packages/ui-mobile`.
- **shadcn / Radix UI:** web components in `@repo/ui` use **Radix UI** primitives by default — not Base UI. See `.cursor/rules/shadcn-radix-ui.mdc`.
- Forms: React Hook Form + Zod in `@repo/domain-*` packages; multi-step web flows use **Formity** (`@formity/react` in `apps/web`) — [docs/manual/19-multi-step-forms.md](docs/manual/19-multi-step-forms.md).

## Scoped rules (Cursor)

| Scope  | Rules                                                                                                                                     |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Global | `code-standards`, `agent-communication`, `dda-architecture`, `eslint-precommit`                                                           |
| Web    | `responsive-web`, `vite-client-*`, `vite-client-multi-step-forms`, `shadcn-radix-ui`, `ui-copy-capitalization`                            |
| Mobile | `mobile-ui`, `mobile-forms`, `mobile-data-fetching`, `mobile-reacticx`, `mobile-expo-dev`, `mobile-native-capabilities`, `testing-mobile` |

Native OS APIs (notifications, camera, haptics): capability modules in `apps/mobile/lib/` with co-located permissions — see `.cursor/rules/mobile-native-capabilities.mdc` and [docs/manual/17-native-device-capabilities.md](docs/manual/17-native-device-capabilities.md).

After editing AI docs, run `bun run sync:ai-docs`.

---

<!-- fallow:setup-hooks:start -->

## Fallow checks

Use fallow for code-quality, cleanup, and setup tasks in this repository. Fallow checks the changed code before each `git commit` and `git push`. In Claude Code and Codex, a PreToolUse hook from `fallow agent install` runs this check and blocks the command when the verdict is `fail`. Other agents run the check themselves: `fallow audit --format json --quiet --explain --gate-marker agent`. If the verdict is `fail`, fix the reported findings before you try again. A JSON runtime error such as `{ "error": true, ... }` does not block.

Audit defaults to `gate=new-only`: only findings introduced by the current changeset affect the verdict. Inherited findings on touched files are reported under `attribution` and annotated with `introduced: false`, but do not block the commit. Set `[audit] gate = "all"` in `fallow.toml` to gate every finding in changed files.

For non-skill agents, treat the task map below as the local onboarding source: run the listed fallow command before destructive edits, before commits, and before pull request handoff.

## Fallow task map

| When the agent is about to...                                        | Run                                                                                                                                                           |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| delete an "unused" export or file                                    | `fallow dead-code --trace <file>:<export>`                                                                                                                    |
| prove a TypeScript symbol's exact consumers before refactoring       | `fallow dead-code --type-aware --symbol-impact <file>:<export-or-class.method>`                                                                               |
| find how one module reaches another                                  | `fallow trace --path <from> <to>` (Reports `reachable: false` instead of failing when no import path exists; type-only hops are reported, not skipped.)       |
| delete an "unused" dependency                                        | `fallow dead-code --trace-dependency <name>`                                                                                                                  |
| migrate a dependency                                                 | `fallow trace --dependency <name> --sites` (Counts each imported name, follows one hop through project wrappers, and counts each use that it cannot resolve.) |
| commit or open a PR                                                  | `fallow audit --base <ref>`                                                                                                                                   |
| read a diff before approving it                                      | `fallow review --base <ref> --brief` (orientation, never gates: deterministic and always exit 0, unlike the audit row)                                        |
| prioritize refactoring                                               | `fallow health --hotspots --targets`                                                                                                                          |
| ask who owns code                                                    | `fallow health --ownership`                                                                                                                                   |
| check untested-but-reachable code                                    | `fallow health --coverage-gaps`                                                                                                                               |
| consolidate duplication                                              | `fallow dupes --trace dup:<fingerprint>`                                                                                                                      |
| find feature flags                                                   | `fallow flags`                                                                                                                                                |
| check which architecture rules apply to a file before changing it    | `fallow guard <files>`                                                                                                                                        |
| check import cycles, boundaries and policy rules after changing code | `fallow architecture`                                                                                                                                         |
| surface security candidates                                          | `fallow security`                                                                                                                                             |
| understand a finding                                                 | `fallow explain <issue-type>`                                                                                                                                 |
| scope a monorepo                                                     | `--workspace <glob> / --changed-workspaces <ref>` (global flags, prefix any command)                                                                          |

<!-- fallow:setup-hooks:end -->
