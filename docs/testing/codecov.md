# Codecov — test coverage

ConMon publishes **unit and component coverage** from CI to [Codecov](https://codecov.io/gh/YOUR_GITHUB_ORG/YOUR_REPO) for trend graphs, pull request comments, and the coverage badge in [README.md](../../README.md).

Coverage is split into three **flags** (monorepo packages):

| Flag      | Package                          | LCOV path (after `test:coverage`)                                                                         |
| --------- | -------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `web`     | `apps/web`                       | `apps/web/coverage/lcov.info`                                                                             |
| `api`     | `apps/api`                       | `apps/api/coverage/lcov.info`                                                                             |
| `domains` | `@repo/domain-*`, `@repo/shared` | Per-package `packages/domains/*/coverage/lcov.info`, `packages/shared/coverage/lcov.info` (when uploaded) |

**Not in Codecov yet:** `@repo/mobile` (Jest coverage optional later). **E2E** (Playwright) and **Maestro** are separate from line coverage.

Configuration: [codecov.yml](../../codecov.yml) · CI upload: [.github/workflows/ci.yml](../../.github/workflows/ci.yml) (`unit-tests` job).

---

## What Codecov provides

- **README badge** — `https://codecov.io/gh/YOUR_GITHUB_ORG/YOUR_REPO/graph/badge.svg`
- **Dashboard** — file tree, history, flag breakdown
- **Pull requests** — patch/project status (from `codecov.yml`; non-blocking until you tighten thresholds)

---

## One-time setup (repository maintainer)

1. Sign in at [codecov.io](https://codecov.io/) with GitHub and **add** `YOUR_GITHUB_ORG/YOUR_REPO`.
2. Open the repo on Codecov → **Settings** → copy the **Repository upload token**.
3. In GitHub: **Settings → Secrets and variables → Actions → New repository secret**
   - Name: `CODECOV_TOKEN`
   - Value: paste the upload token
4. (Recommended) Install the [Codecov GitHub App](https://github.com/apps/codecov) on the repository for richer PR checks.
5. Merge a change that runs CI on `development` or `main`. After the **Unit and component tests** job finishes, the dashboard should show the first report (badge may take one run to stabilize).

**Private repositories** require `CODECOV_TOKEN` on every upload. Public repos still use the token in this workflow for consistent uploads.

---

## What is committed in the repo

| Piece                     | Location                                                                                 |
| ------------------------- | ---------------------------------------------------------------------------------------- |
| Coverage rules and flags  | [codecov.yml](../../codecov.yml)                                                         |
| CI: run coverage + upload | [.github/workflows/ci.yml](../../.github/workflows/ci.yml)                               |
| Root script               | `bun run test:coverage` in [package.json](../../package.json)                            |
| Web (Vitest + v8)         | `apps/web` → `test:coverage`, [vite.config.ts](../../apps/web/vite.config.ts)            |
| API / domains (Bun)       | `test:coverage` → `bun test --coverage --coverage-reporter=lcov --coverage-dir=coverage` |

CI runs:

1. `turbo run test --filter=@repo/mobile` — tests without coverage upload
2. `bun run test:coverage` (root script — web, api, each `@repo/domain-*`, and `@repo/shared`)
3. `codecov/codecov-action@v5` uploads web + api LCOV; Codecov flag `domains` maps to `packages/domains/` and `packages/shared/src/`

`fail_ci_if_error` is **false** until uploads are verified; set to **true** in CI when `CODECOV_TOKEN` is stable.

---

## Local workflow (developers)

From repo root:

```bash
bun run test:coverage
```

This runs Turbo `test:coverage` for **web**, **api**, domain packages, and **shared**.

**HTML report (web):** open `apps/web/coverage/index.html` in a browser.

**Per package:**

```bash
cd apps/web && bun run test:coverage
cd apps/api && bun run test:coverage
cd packages/domains/hierarchy && bun run test:coverage
```

Generated `coverage/` directories are **gitignored**. Do not commit LCOV or HTML output.

### Optional: upload from your machine

For debugging Codecov parsing without pushing:

1. Install the [Codecov CLI](https://docs.codecov.com/docs/codecov-uploader) or use the uploader action locally.
2. Export `CODECOV_TOKEN` in your shell (never commit the token).
3. Upload one file, e.g. `apps/web/coverage/lcov.info` with flag `web`.

---

## README badge markup

```markdown
[![codecov](https://codecov.io/gh/YOUR_GITHUB_ORG/YOUR_REPO/graph/badge.svg)](https://codecov.io/gh/YOUR_GITHUB_ORG/YOUR_REPO)
```

Link target is the Codecov project page; percentage comes from the latest upload on the default branch.

---

## Troubleshooting

| Symptom                               | Likely cause                                          | Fix                                                                                              |
| ------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Badge shows unknown or 0%             | No successful upload yet                              | Complete CI with `CODECOV_TOKEN` set; check Actions log for upload step                          |
| Upload step fails / 401               | Missing or wrong token                                | Regenerate token on Codecov; update GitHub secret                                                |
| Empty or partial report               | Wrong LCOV paths                                      | Run `bun run test:coverage` locally; confirm each `coverage/lcov.info` exists                    |
| Files missing from tree               | Path outside flag paths                               | Adjust `flag_management` paths in [codecov.yml](../../codecov.yml)                               |
| Duplicate or inflated %               | Same files in multiple flags                          | Keep flags scoped to `apps/web/src`, `apps/api/src`, `packages/domains/`, `packages/shared/src/` |
| API coverage fails locally on Windows | Known Bun coverage instability on some Windows builds | Rely on Linux CI for API LCOV; web/core coverage usually runs locally                            |

---

## Future improvements

- Add **`mobile`** flag when Jest runs with `--coverage` in CI.
- Raise **`fail_ci_if_error: true`** and optional **project target** (e.g. 80%) in `codecov.yml`.
- Wire **Playwright** coverage only if you adopt Istanbul instrumentation for E2E (unusual; keep E2E separate unless product requires it).

## See also

- [E2E test database](e2e-test-database.md)
- [Mobile unit testing](mobile-unit-testing.md)
- [Testing pyramid](../domain-driven-architecture/11-testing-pyramid.md)
