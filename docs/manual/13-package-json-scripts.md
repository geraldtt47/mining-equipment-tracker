# 13 — `package.json` scripts conventions

How root and workspace scripts are organized in this monorepo, when to add new ones, and how that relates to ESLint + Husky.

**Command catalog (what to run):** [03-scaffold-commands.md](./03-scaffold-commands.md)  
**New repo bootstrap:** [docs/product/README.md](../product/README.md) · `bun run template:install`

---

## Mental model

| Layer               | Location                      | Purpose                                                                  |
| ------------------- | ----------------------------- | ------------------------------------------------------------------------ |
| **Orchestration**   | Root `package.json`           | Stable aliases developers and CI invoke (`bun run dev`)                  |
| **Execution**       | Each workspace `package.json` | Real `dev` / `build` / `lint` for that app or package                    |
| **Graph & cache**   | `turbo.json` `tasks`          | Which task names exist, `dependsOn`, outputs, `globalEnv`                |
| **One-off tooling** | `scripts/*.ts` at repo root   | Repo-wide maintenance (`sync-ai-instructions.ts`, `measure-ai-rules.ts`) |
| **Product scripts** | `apps/<app>/scripts/`         | Seeds, migrations helpers tied to one deployable                         |

Root scripts should stay **thin**: delegate to Turbo, `bun scripts/…`, or `cd apps/… && bun run …`.

---

## Root scripts catalog

Full **how it works** reference for common root `package.json` scripts. Not every repo ships every script — each section lists **what must exist** in your workspace before the command succeeds.

**Related:** mobile workspace scripts in [09-mobile-app-scaffold.md](./09-mobile-app-scaffold.md).

### Project layouts (what changes per fork)

| Layout                                                 | Typical workspaces                      | `dev` at root usually runs                                                 |
| ------------------------------------------------------ | --------------------------------------- | -------------------------------------------------------------------------- |
| **Budget monolith** (RozeBud `apps/web` Next + Mastra) | `@repo/web` only; API under `app/api/*` | Web app only — no separate `apps/api`                                      |
| **Split web + API** (helpdesk-style template)          | `@repo/web` + `@repo/api`               | Both servers in parallel                                                   |
| **Slim startup template** (this repo default)          | `web` (Vite) + `api`                    | Web + API via filtered `dev`; use `dev:all` for every workspace with `dev` |

`template:install --apps dashboard,api,mobile` copies the split layout; RozeBud dogfoods monolith web.

### Workspace filters (`--filter`)

Turbo and `bun run --filter` target the workspace **`name`** in each `package.json`, not the folder path.

| You might expect | Common actual `name`       | Notes                            |
| ---------------- | -------------------------- | -------------------------------- |
| Web app          | `@repo/web`                | RozeBud / template Next fork     |
| Web app          | `web`                      | This slim template (`apps/web`)  |
| API server       | `@repo/api` or `api`       | Only when `apps/api` exists      |
| Mobile           | `@repo/mobile` or `mobile` | Check `apps/mobile/package.json` |
| Mail previews    | `@repo/mail`               | Only when `packages/mail` exists |
| Theme            | `@repo/theme`              | `packages/theme`                 |

If a root script says `--filter=@repo/web` but your app is named `web`, change the filter or align the workspace name — the command will not find a package.

### Turbo vs `bun run --filter` fallback

Many forks use:

```json
"web:dev": "turbo run dev --filter=@repo/web || bun run --filter @repo/web dev"
```

1. **First branch — Turbo** — runs the task through the Turbo graph (`turbo.json`), respects `dependsOn` (e.g. `@repo/theme#build` before `dev`), caching, and persistent dev servers.
2. **Fallback — Bun workspaces** — if Turbo exits non-zero (Turbo missing, task not in graph, filter mismatch), Bun runs the workspace script directly without Turbo orchestration.

Both branches require the target workspace to define a `dev` script. The fallback does **not** magically add missing apps.

### Monorepo-wide tasks

**`dev` — `turbo run dev …` or `turbo dev`**

Starts workspaces that define `dev`, subject to Turbo filters.

- **Split layout example:** `turbo run dev --filter=@repo/web --filter=@repo/api` — only those two; often paired with `bun run --parallel --filter … dev` as fallback.
- **This repo:** `turbo dev --filter=web --filter=api` — daily driver (Vite `:5173` + Express `:3000`). Use **`dev:all`** (`turbo dev`) to start every participating workspace (mobile, Storybook, email preview, etc.).
- Turbo `dev` is **persistent** (`cache: false` in `turbo.json`) and may depend on upstream builds (here: `@repo/theme#build`).

**`build` — `turbo run build`**

Builds all workspaces that define `build`, in dependency order (`^build` in `turbo.json`). CI and release pipelines use this.

**`lint` — `turbo run lint`**

ESLint (or workspace-defined lint) across packages that define `lint`. Distinct from `expo lint` on mobile — use `mobile:lint` for Expo-only mobile lint via Turbo filter.

**`typecheck` — `turbo run typecheck`**

Runs `tsc --noEmit` (or each workspace’s `typecheck` script). Some older docs use `type-check`; align script name with `turbo.json` tasks.

### Web and API dev aliases

Only when the corresponding app exists and defines `dev`.

| Script           | Typical implementation                                                 | What it does                                                  |
| ---------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------- |
| **`web:dev`**    | `turbo run dev --filter=@repo/web \|\| bun run --filter @repo/web dev` | Next/Vite dashboard only.                                     |
| **`api:dev`**    | `turbo run dev --filter=@repo/api \|\| bun run --filter @repo/api dev` | Standalone API (Hono/Fastify/etc.) — **requires `apps/api`**. |
| **`client:dev`** | Same as `web:dev`                                                      | Alias naming (frontend team).                                 |
| **`server:dev`** | Same as `api:dev`                                                      | Alias naming (backend team).                                  |

**Monolith note:** RozeBud has no `api:dev` — run `web:dev` and use `apps/web/app/api/*` routes.

Default ports vary by preset — **this repo:** web **5173** (Vite, `strictPort`), API **3000**, React Email preview **3001**, marketing landing **3002**, Storybook **6006**. PowerSync **8080** is Docker; `kill-ports` does not free it.

### Mail (optional)

**Requires `packages/mail` (`@repo/mail`)** with matching scripts.

| Script            | What it does                                                  |
| ----------------- | ------------------------------------------------------------- |
| **`mail:dev`**    | Dev server for React Email previews (local browser).          |
| **`mail:export`** | Static HTML export of templates (CI or handoff to providers). |

Not in the slim startup template; added by full product / `template:install` kits.

### Dev hygiene and recovery

These are **repo-specific** — paths and ports are hardcoded in the script string. Customize when you fork.

| Script                               | What it does                                                                | Prerequisites                                                                                                                          |
| ------------------------------------ | --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| **`clean:workspace-node-modules`**   | Deletes `node_modules` under listed workspace folders via Node `fs.rmSync`. | Paths in the one-liner must match your `apps/*` and `packages/*` layout.                                                               |
| **`rebuild:workspace-node-modules`** | `clean:workspace-node-modules` then `bun install`.                          | Full reinstall after hoisting corruption or bad links.                                                                                 |
| **`repair:dev`**                     | Rebuild workspace `node_modules`, kill common dev ports, then `dev`.        | “Turn it off and on again” when Metro/Vite/API ports are stuck.                                                                        |
| **`clear:cache:dev`**                | Removes dev caches (e.g. `apps/web/node_modules/.vite`).                    | Path must match your web framework — `.next` for Next; Vite uses `node_modules/.vite`.                                                 |
| **`kill-port`**                      | `bunx kill-port 5173`                                                       | Frees Vite dev port (this repo).                                                                                                       |
| **`kill-ports`**                     | `bunx kill-port 5173 3000 3001 3002 6006`                                   | Frees Vite, API, React Email, marketing, and Storybook dev ports before restart. Does not kill Docker (PowerSync 8080, Postgres 5434). |

`kill-port` uses the [`kill-port`](https://www.npmjs.com/package/kill-port) package via `bunx` — no local install required.

### Mobile (root aliases)

Delegate to `apps/mobile` scripts — see [09-mobile-app-scaffold.md](./09-mobile-app-scaffold.md) for what each mobile script does internally.

> **Expo / mobile: run from app directory** — Expo CLI resolves `app.config.js`, `metro.config.js`, and native folders (`android/`, `ios/`) relative to the **process cwd**. Do **not** use `bun run --filter @repo/mobile` for native/Expo CLI tasks (`android`, `ios`, `prebuild`, release builds). Use root `mobile:*` aliases (which `cd` into `apps/mobile`) or `cd apps/mobile && bun run <script>` directly. Turbo `--filter` is fine for `mobile:dev` and `mobile:lint`.

| Script                                                                                  | Typical implementation                                       | Requires                                                        |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------ | --------------------------------------------------------------- |
| **`mobile:dev`**                                                                        | `turbo run dev --filter=mobile` or `--filter=@repo/mobile`   | `apps/mobile` with `dev` / `start`                              |
| **`mobile:dev:clear`**                                                                  | `cd apps/mobile && bun run dev:clear`                        | Same as `mobile:dev` with Expo `-c` (clears Metro cache)        |
| **`mobile:android`**                                                                    | `cd apps/mobile && bun run android`                          | Mobile `android` script (`expo run:android --device`)           |
| **`mobile:android:release:test`**                                                       | `cd apps/mobile && node scripts/run-android-device.mjs test` | Release variant on device; debug signing                        |
| **`mobile:android:release:prod`**                                                       | `cd apps/mobile && node scripts/run-android-device.mjs prod` | Release variant on device; upload keystore                      |
| **`mobile:android:standalone`**                                                         | `bun run mobile:android:release:prod`                        | Alias for prod device release                                   |
| **`mobile:ios`**                                                                        | `cd apps/mobile && bun run ios`                              | macOS + Xcode for iOS                                           |
| **`mobile:lint`**                                                                       | `turbo run lint --filter=mobile`                             | Mobile workspace defines `lint`                                 |
| **`mobile:prebuild`**                                                                   | `cd apps/mobile && bun run prebuild`                         | Expo prebuild scripts in mobile package                         |
| **`mobile:prebuild:android`** / **`mobile:prebuild:ios`** / **`mobile:prebuild:clean`** | `cd apps/mobile && bun run prebuild:…`                       | Same                                                            |
| **`mobile:keystore:create`**                                                            | `cd apps/mobile && bun run keystore:create`                  | JDK `keytool`; once per app                                     |
| **`mobile:build:aab`**                                                                  | `cd apps/mobile && bun run build:aab`                        | Signed Play bundle — [manual 15](./15-mobile-release-builds.md) |
| **`mobile:build:apk`**                                                                  | `cd apps/mobile && bun run build:apk`                        | Signed sideload APK                                             |
| **`mobile:verify:signature`**                                                           | `cd apps/mobile && bun run verify:signature`                 | keytool on release AAB                                          |
| **`mobile:maestro`**                                                                    | `maestro test apps/mobile/maestro/flows/`                    | Device/emulator + built app                                     |
| **`mobile:icons`**                                                                      | `node scripts/generate-mobile-icons.mjs`                     | `packages/theme/brand/` + sharp                                 |

### Theme and brand assets

**Requires `packages/theme` (`@repo/theme`).** Brand scripts also need `packages/brand` and root generator scripts in fuller forks.

| Script                 | What it does                                                                                    | Requires                                                                                                          |
| ---------------------- | ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| **`theme:build`**      | Compiles active theme preset → `packages/theme/dist/` (`vars.css`, `tokens-mobile.json`, etc.). | `@repo/theme` with `build` or `theme:build` script                                                                |
| **`theme:set`**        | Switches active preset (e.g. lyra / nova / luma) and compiles.                                  | `theme:set` in `@repo/theme` **or** `bun run packages/theme/scripts/compile-theme.ts set -- <preset>` (this repo) |
| **`brand:icons`**      | Generates mobile + web icons/favicons from brand assets.                                        | `scripts/generate-mobile-icons.mjs`, `scripts/generate-web-icons.mjs`                                             |
| **`brand:email-logo`** | `theme:build` then email logo asset.                                                            | `scripts/generate-email-logo.mjs` (fuller forks; ConMon folds email logo into `generate-web-icons.mjs`)           |
| **`brand:assets`**     | `theme:build` then `brand:icons`.                                                               | This repo: `bun run theme:build && bun run brand:icons`                                                           |

Run `theme:build` before Storybook, mobile dev, or web dev when theme outputs are missing — Turbo may already depend on it for `dev`.

### This repo (`asset-conmon-tracker`) today

Root `package.json` scripts:

| Script                                  | Command                                                      | Notes                                                                                   |
| --------------------------------------- | ------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| `dev`                                   | `turbo dev --filter=web --filter=api \|\| …`                 | Daily driver: Vite + Express only                                                       |
| `dev:all`                               | `turbo dev`                                                  | All workspaces with `dev` (mobile, Storybook, email, etc.)                              |
| `web:dev`                               | `turbo dev --filter=web \|\| …`                              | Vite PWA only                                                                           |
| `api:dev`                               | `turbo dev --filter=api \|\| …`                              | Express API only                                                                        |
| `build`                                 | `turbo build`                                                |                                                                                         |
| `lint`                                  | `turbo lint`                                                 |                                                                                         |
| `format`                                | `turbo format`                                               |                                                                                         |
| `typecheck`                             | `turbo typecheck`                                            |                                                                                         |
| `kill-port`                             | `bunx kill-port 5173`                                        | Free Vite port                                                                          |
| `kill-ports`                            | `bunx kill-port 5173 3000 3001 3002 6006`                    | Vite + API + email + marketing + Storybook (not Docker PowerSync 8080)                  |
| `clean:workspace-node-modules`          | Node one-liner                                               | Listed `apps/*` and `packages/*` paths                                                  |
| `rebuild:workspace-node-modules`        | clean + `bun install`                                        |                                                                                         |
| `clear:cache:dev`                       | Removes `apps/web/node_modules/.vite`                        |                                                                                         |
| `repair:dev`                            | rebuild + kill-ports + `dev`                                 | Recovery when dev env is stuck                                                          |
| `theme:build`                           | `bun run --filter=@repo/theme build`                         |                                                                                         |
| `theme:set`                             | `bun run packages/theme/scripts/compile-theme.ts set`        | Pass preset: `bun run theme:set -- lyra`                                                |
| `brand:icons`                           | mobile + web icon generators                                 |                                                                                         |
| `brand:assets`                          | `theme:build` then `brand:icons`                             |                                                                                         |
| `mobile:dev`                            | `turbo dev --filter=@repo/mobile`                            |                                                                                         |
| `mobile:dev:clear`                      | `cd apps/mobile && bun run dev:clear`                        | Clears Metro cache (`-c`)                                                               |
| `mobile:android` / `mobile:ios`         | `cd apps/mobile && bun run android` / `ios`                  | Physical device (debug + Metro)                                                         |
| `mobile:android:release:test`           | `cd apps/mobile && node scripts/run-android-device.mjs test` | Release on device; debug signing                                                        |
| `mobile:android:release:prod`           | `cd apps/mobile && node scripts/run-android-device.mjs prod` | Release on device; upload keystore                                                      |
| `mobile:android:standalone`             | `bun run mobile:android:release:prod`                        | Alias for prod device release                                                           |
| `mobile:lint`                           | `turbo lint --filter=@repo/mobile`                           |                                                                                         |
| `mobile:prebuild` (+ android/ios/clean) | `cd apps/mobile && bun run prebuild` (+ variants)            |                                                                                         |
| `mobile:keystore:create`                | `cd apps/mobile && bun run keystore:create`                  | Once; JDK                                                                               |
| `mobile:build:aab` / `mobile:build:apk` | Signed release artifacts                                     | [manual 14–15](./14-mobile-credentials-and-signing.md)                                  |
| `mobile:verify:signature`               | Cert fingerprint on AAB                                      | After `build:aab`                                                                       |
| `mobile:maestro`                        | `maestro test apps/mobile/maestro/flows/`                    |                                                                                         |
| `mobile:icons`                          | `node scripts/generate-mobile-icons.mjs`                     |                                                                                         |
| `web:icons`                             | `node scripts/generate-web-icons.mjs`                        | Includes `logo-email.png`                                                               |
| `storybook-native:dev`                  | `turbo dev --filter=@repo/storybook-native`                  |                                                                                         |
| `storybook:dev`                         | `turbo dev --filter=@repo/storybook`                         |                                                                                         |
| `email:dev`                             | `bun run --filter @repo/email dev`                           | React Email preview `:3001`                                                             |
| `docker:compose`                        | `docker compose -p asset-conmon-tracker …`                   | Shared Compose prefix (used by infra scripts)                                           |
| `docker:infra:up`                       | `bun scripts/docker-infra-up.ts`                             | Postgres, Mailpit, MinIO, PowerSync (+ init jobs); LocalStack when `LOCALSTACK_ENABLED` |
| `docker:infra`                          | `bun run docker:infra:up`                                    | Backward-compat alias                                                                   |
| `docker:infra:down`                     | `bun scripts/docker-infra-down.ts`                           | Stop local infra stack (includes LocalStack profile when enabled)                       |
| `docker:infra:verify`                   | `bun scripts/docker-infra-verify.ts`                         | HTTP + `pg_isready` checks (colored OK/FAIL); LocalStack health when enabled            |
| `aws:local:bootstrap`                   | `bun scripts/aws-local-cdk.ts bootstrap`                     | CDK bootstrap against LocalStack (requires enable + running container)                  |
| `aws:local:deploy`                      | `bun scripts/aws-local-cdk.ts deploy`                        | Bootstrap + deploy `infra/aws-local` messaging stack                                    |
| `aws:local:destroy`                     | `bun scripts/aws-local-cdk.ts destroy`                       | Remove CDK stack from LocalStack                                                        |
| `docker:infra:post-migrate`             | `bun run docker:infra:repair-powersync`                      | Run after `db:migrate` when sync rules change                                           |
| `db:migrate`                            | `bun run --cwd packages/database db:migrate`                 | Prisma migrate dev (loads root `.env`)                                                  |
| `db:generate`                           | `bun run --cwd packages/database db:generate`                | Regenerate Prisma client                                                                |
| `db:studio`                             | `cd packages/database && bun run db:studio`                  | Prisma Studio                                                                           |

---

## Root script patterns (RozeBud)

### 1. Turbo-wide tasks

```json
"dev": "turbo dev",
"build": "turbo build",
"lint": "turbo lint",
"type-check": "turbo type-check"
```

Every workspace that defines the same script name participates. Task behavior is defined in **`turbo.json`** (e.g. `build` depends on `^build` and `^db:generate`).

**When adding a cross-package task:** add the script to each relevant workspace, add a `tasks` entry in `turbo.json` if you need `dependsOn` / `outputs`, then expose a root alias if humans or CI should call it often.

### 2. Filtered app shortcuts

```json
"web:dev": "turbo run build --filter=@repo/schemas --filter=@repo/types && turbo run dev --filter=@repo/web",
"mobile:dev": "turbo run dev --filter=@repo/mobile",
"db:studio": "turbo run db:studio --filter=@repo/database"
```

Use **`--filter=<package name>`** (from workspace `package.json` `"name"`) for one app or package. Prefer a root alias when the team runs it daily.

Template forks use `dashboard` / `api` instead of `@repo/web`; same pattern, different filter names.

### 3. Direct Bun invocations

```json
"sync:ai-docs": "bun scripts/sync-ai-instructions.ts",
"template:install": "bun template-kit/scripts/install-kit.ts",
"seed": "bun --env-file=.env --cwd apps/web scripts/seed/cli.ts"
```

- **`bun scripts/…`** — repo-root TypeScript CLIs.
- **`bun --cwd <path>`** — run in a workspace without adding a script there.
- **`bun --env-file=…`** — load env for seeds and ops scripts (never commit secrets).

### 4. Workspace delegation

```json
"e2e:db:setup": "bun run --cwd e2e db:setup",
"theme:build": "bun run --filter=@repo/theme build"
```

Expose E2E or package scripts at the root only if they are part of the documented workflow.

### 5. Lifecycle / quality gate

```json
"prepare": "husky install",
"lint-staged": "lint-staged"
```

Installed by **`template:install`** when devops runs. **`prepare`** runs after `bun install` and wires Git hooks. Husky does **not** call ESLint config files by name; see [ESLint + Husky](#eslint--husky-new-project) below.

### 6. Fallow (codebase health, local)

Root devDependency `fallow` (CLI + MCP). Agent wiring: `bun run fallow:agent:install` (see [AGENTS.md](../../AGENTS.md) task map). MCP: [`.cursor/mcp.json`](../../.cursor/mcp.json), [`.mcp.json`](../../.mcp.json). Full docs: https://fallow.tools/docs/

| Script                                         | Purpose                                                                    |
| ---------------------------------------------- | -------------------------------------------------------------------------- |
| `fallow:recommend`                             | Read-only config proposal for this monorepo                                |
| `fallow:audit`                                 | Pre-PR pass (dead code, complexity, dupes, styling); default new-only gate |
| `fallow:health`                                | Complexity hotspots and health score                                       |
| `fallow:dead-code`                             | Unused exports and dependencies                                            |
| `fallow:dupes`                                 | Duplication report                                                         |
| `fallow:architecture`                          | Import cycles and boundary rules                                           |
| `fallow:guard`                                 | Rules for specific paths — pass args after `--`                            |
| `fallow:analyze`                               | Full-repo graph pass                                                       |
| `fallow:agent:install` / `fallow:agent:status` | Refresh or inspect agent harness files                                     |

Example: `bun run fallow:guard -- apps/web/src/routes/foo.tsx`. Not in GitHub CI unless you add it later.

---

## Naming conventions

| Pattern        | Example                                        | Use for                      |
| -------------- | ---------------------------------------------- | ---------------------------- |
| `area:action`  | `web:dev`, `seed:reset`, `e2e:db:setup`        | Group related commands       |
| `tool:install` | `template:install`, `template:install:dry-run` | Installer CLIs               |
| No colon       | `dev`, `build`, `seed`                         | Primary monorepo verbs       |
| Role suffix    | `seed:admin`, `seed:mentor`                    | Variants of one entry script |

Avoid cryptic abbreviations in **public** root names; keep them grep-friendly in docs and AGENTS.

---

## Where to add a new script

```mermaid
flowchart TD
  Q[Who runs it?]
  Q -->|All packages in CI| W[Each workspace package.json + turbo.json task + optional root alias]
  Q -->|One app only| A[apps/foo/package.json; optional root foo:task]
  Q -->|Repo maintenance| R[scripts/my-tool.ts + root bun scripts/my-tool.ts]
  Q -->|Template / fork only| T[template-kit + install-kit.ts + docs/template-kit.md]
```

1. **Document** the command in [03-scaffold-commands.md](./03-scaffold-commands.md) (implemented table) or in `docs/product/` if product-specific.
2. **CI** — if it must run on every PR, wire it in `.github/workflows/` (often `turbo run … --filter=...[origin/main]`).
3. **Forks** — if every new product needs it, add to `template-kit` and `install-kit.ts` `ensurePackageJsonScript` when appropriate.

---

## `template:install` and root `package.json`

`template-kit/scripts/install-kit.ts` may patch an existing target `package.json` (without overwriting unrelated scripts):

| Script                          | When added            |
| ------------------------------- | --------------------- |
| `sync:ai-docs`                  | AI context install    |
| `template:install`              | Point at install-kit  |
| `prepare`                       | Husky                 |
| `lint-staged`                   | Pre-commit            |
| `e2e:db:setup` / `e2e:db:reset` | `--database postgres` |

Full devops install also copies **ESLint + Husky** files (see below). See [docs/template-kit.md](../template-kit.md).

---

## ESLint + Husky (new project)

### Do you copy `eslint.config.mjs` and `eslint.shared.mjs`?

**Yes — both belong at the repo root** for this template’s quality gate. They are the right split:

| File                    | Role                                                                                                            |
| ----------------------- | --------------------------------------------------------------------------------------------------------------- |
| **`eslint.shared.mjs`** | Shared flat-config chunks: naming, complexity, DDA import zones, security plugins — reusable from root and apps |
| **`eslint.config.mjs`** | Root ESLint entry: `ignores` + `import { sharedEslintConfig } from './eslint.shared.mjs'`                       |

**Recommended:** run `bun run template:install` (with devops, not `--skip-devops`). It copies from `template-kit/devops/eslint/*.template.mjs` to repo root per [template-kit/MANIFEST.json](../../template-kit/MANIFEST.json).

**Husky does not read these files directly.** The chain is:

```
git commit
  → .husky/pre-commit  →  bun run lint-staged
  → lint-staged.config.js  →  bun oxlint --deny-warnings + bun oxfmt on staged files
  → ESLint resolves config (root eslint.config.mjs for paths run from repo root)
```

So you also need:

| File                                   | Purpose                                                                     |
| -------------------------------------- | --------------------------------------------------------------------------- |
| `lint-staged.config.js`                | Oxlint + Oxfmt on staged files (excludes `.cursor/`, `template-kit/`, etc.) |
| `.oxlintrc.json`                       | Oxlint rules + DDA import overrides for `apps/**`                           |
| `.oxfmtrc.json`                        | Oxfmt formatting (pre-commit); Prettier remains for CI `format:check`       |
| `.husky/pre-commit`                    | Calls `lint-staged`                                                         |
| Root `prepare` + `lint-staged` scripts | Husky install + lint-staged CLI                                             |
| DevDependencies                        | `husky`, `lint-staged`, `oxlint`, `oxfmt`, `eslint`, plugins                |

### App-level ESLint (RozeBud)

`apps/web/eslint.config.mjs` and `apps/mobile/eslint.config.mjs` **import `../../eslint.shared.mjs`** and add framework rules (e.g. Next.js via `FlatCompat`). Turbo `lint` in each workspace typically runs ESLint with that app’s config.

When copying to a **new** project manually:

1. Root `eslint.shared.mjs` + `eslint.config.mjs`
2. Per-app `eslint.config.mjs` that extends shared (match your apps)
3. Husky + lint-staged trio above
4. Run `bun install` so `prepare` installs hooks

**Do not** copy only one of the two root ESLint files — `eslint.config.mjs` imports `./eslint.shared.mjs`.

### Cursor rule

Pre-commit behavior is summarized in [`.cursor/rules/eslint-precommit.mdc`](../../.cursor/rules/eslint-precommit.mdc) (`--max-warnings=0`).

---

## Related

- [03-scaffold-commands.md](./03-scaffold-commands.md) — command reference
- [ARCHITECTURE.md](../../ARCHITECTURE.md) — monorepo tiers and Turbo CI filters
- [HUSKY_MIGRATION.md](../../HUSKY_MIGRATION.md) — full Husky + ESLint setup notes
- [docs/template-kit.md](../template-kit.md) — what install copies
