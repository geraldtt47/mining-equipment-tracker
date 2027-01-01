# Run CI locally (validate-and-build + unit tests)

Mirror [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml) jobs **`validate-and-build`** and **`unit-tests`** before you push to `master` or open a PR. GitHub Actions then acts as a second check and unblocks [Deploy Production](../../.github/workflows/deploy-production.yml) (GHCR + Dokploy) when green.

Playwright E2E on Actions is **opt-in** (`E2E_ENABLED=true`); run browser tests locally with the e2e package when needed.

## Quick start

From the **repo root**:

```bash
git fetch origin master
bun install --frozen-lockfile
bun run ci:local
```

Ensure `DATABASE_URL` is set for Prisma generate (same as CI is fine), for example:

```bash
# PowerShell
$env:DATABASE_URL='postgresql://build:build@localhost:5432/build'
bun run ci:local
```

**`ci:local`** runs, in order:

1. `bun run lint:fast` — Oxlint + Oxfmt (whole repo)
2. `bun run db:generate` — Prisma client
3. `bunx turbo run lint:eslint format:check typecheck build` — same workspace filters as CI
4. `bun run sync:ai-docs`
5. Mobile `test` + web/api/domain `test:coverage` — same filters as CI `unit-tests`

## Stricter (pre-release)

When you want every workspace, not just the CI slice:

```bash
bun run ci:local:full
```

Runs `lint:fast`, full `bun run lint`, `format:check`, `typecheck`, `build`, and `test`.

## Fixing common failures

| Step           | Command                                    | Fix                                                |
| -------------- | ------------------------------------------ | -------------------------------------------------- |
| `lint:fast`    | `bun oxfmt .` or `bun run format`          | See [13-package-json-scripts.md](../manual/13-package-json-scripts.md) |
| ESLint         | `bun run --filter <workspace> lint:eslint` | Fix reported rules in that package                 |
| Typecheck      | `bun run typecheck`                        | Run Turbo `build` first so workspace deps emit types |
| `format:check` | `bunx prettier --write <paths>`            | Respect `.prettierignore`                          |
| Tests          | `bun run test:unit`                        | Fix failing specs                                  |
| `sync:ai-docs` | `bun run sync:ai-docs`                     | Sync `AGENTS.md` ↔ Copilot instructions            |

## Git hooks vs `ci:local`

| Hook           | When            | Scope                                                                 |
| -------------- | --------------- | --------------------------------------------------------------------- |
| **pre-commit** | `git commit`    | Staged JS/TS: Oxlint + oxfmt via lint-staged                          |
| **pre-push**   | `git push`      | Push to `development`: oxfmt/oxlint on **files in the push** only; push to `master` / `main`: full **`lint:fast`** with oxfmt auto-fix retry |
| **`ci:local`** | Before merge    | Full validate-and-build + unit-tests mirror                           |

Pre-commit does not run ESLint, Turbo build, or full Prettier. Use **`ci:local`** before merging to `master`. Override pre-push: `SKIP_PREPUSH=1 git push` (PowerShell: `$env:SKIP_PREPUSH='1'; git push`).

### Windows and pre-push to `master`

Pushing directly to **`master`** runs the full **`lint:fast`** gate locally. GitHub Actions runs the same step on **Linux**. On Windows, CRLF vs LF can make `oxfmt --check` fail on paths you did not change even though CI is green.

| Situation                               | What to do                                                                 |
| --------------------------------------- | -------------------------------------------------------------------------- |
| Normal merge to `master`                | Run **`bun run ci:local`** (or rely on PR CI) before merge                 |
| Pre-push blocks only on repo-wide oxfmt | Hook auto-runs **`bun oxfmt .` once**; commit formatting and push again    |
| Emergency bypass                        | **`SKIP_PREPUSH=1`** — do not skip **`ci:local`** habitually               |
| Day-to-day pushes                       | Work on **`development`** — pre-push only checks **files in that push**   |
| Parity with Linux                       | Run `lint:fast` / `ci:local` in **WSL** when needed                        |

## Solo workflow (`development` → `master`)

1. Commit on **`development`** (lint-staged on touched files).
2. Before merging to **`master`**: `git fetch origin master && bun run ci:local`.
3. Merge **`development` → `master`** (PR recommended) → CI → **Deploy Production** (GHCR + Dokploy) when CI passes.

Pushing only to **`development`** runs CI and may trigger **`deploy-development.yml`**; it does **not** run production GHCR deploy.

## Related

- [04 — GitHub Actions CI/CD](../deployment/github-actions-cicd.md)
- [28 — GHCR + Dokploy runbook](../deployment/ghcr-dokploy-deploy.md)
- [AGENTS.md](../../AGENTS.md) — command table