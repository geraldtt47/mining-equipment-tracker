# Template repository and new monorepo

This guide explains how to go from the **RozeBud / DDA reference monorepo** to a **GitHub template repository**, then to a **new product repo**—including which folders belong together and where Docker/Dokploy files live.

**For new teammates:** start with [branches-ci-and-environments.md](./branches-ci-and-environments.md) after skimming the diagram below.

---

## Simple analogy

Think of three houses:

1. **Reference house (RozeBud)** — fully furnished with one product’s furniture (`apps/web`, coaching, Mastra).
2. **Template house** — same floor plan and utilities (docs, `.cursor`, `compose/`, CI), empty product rooms.
3. **Your product house** — clone of the template; you add `packages/yourproduct-core` and enable apps in the preset.

You do **not** copy RozeBud’s product code into the template. You **do** copy architecture, docs, agent rules, and deployment shape.

---

## Phase A — Collect from RozeBud (one-time)

Copy these into a **staging folder** or directly into your future template repo:

### Always copy (platform + docs)

| Path                                                   | Why it travels                              |
| ------------------------------------------------------ | ------------------------------------------- |
| `docs/domain-driven-architecture/`                     | Architecture hub (modules 00–18)            |
| `docs/architecture/domain-driven-architecture-full.md` | Long-form archive                           |
| `docs/architecture/`                                   | CAPABILITIES, DDA-STARTUP                   |
| `docs/manual/`                                         | Operator procedures                         |
| `docs/deployment/`                                     | Deployment guides (Docker, Dokploy, CI/CD, …) |
| `docs/scaffold/`                                       | This guide + branches/CI                    |
| `docs/i18n-playbook.md`, `docs/template-kit.md`        | i18n + installer                            |
| `stitch/`, `docs/stitch/`, `docs/DESIGN.md` (example)  | Design contracts                            |
| `template-kit/`                                        | `template:install` sources                  |
| `.cursor/rules/` (generic)                             | Standards, DDA, ESLint gate                 |
| `eslint.shared.mjs`, Husky, lint-staged                | Quality gate                                |
| `packages/i18n`                                        | Locales from day one                        |
| Platform packages you need                             | `auth`, `database`, `theme`, `schemas`, …   |

### Copy selectively (golden / heavy)

| Path                                                      | When                                               |
| --------------------------------------------------------- | -------------------------------------------------- |
| `packages/knowledge-base`, `projections`, `payments`, …   | When product needs them                            |
| `.cursor/agents/`, `.cursor/skills/`, `.cursor/commands/` | Stack-specific (Mastra, Playwright)                |
| `.agents/skills/`, `skills-lock.json`                     | Vendor skills                                      |
| `e2e/`                                                    | Postgres E2E (or use `template-kit/e2e` scaffolds) |

### Do **not** put in the template (RozeBud-only)

| Path                                             | Reason                                                                 |
| ------------------------------------------------ | ---------------------------------------------------------------------- |
| `apps/web` (RozeBud monolith)                    | Budget-monolith exception; template uses `apps/dashboard` + `apps/api` |
| RozeBud seeds, coaching Mastra, product `*-core` | Product-specific                                                       |
| Secrets, `.env`                                  | Never commit                                                           |

---

## Phase B — Normalize into a template repository

1. **Strip product apps** you are not shipping as defaults; keep scaffold apps or empty `apps/` with README stubs.
2. **Run or document** `bun run template:install` against the template repo itself only if you are **generating** a fresh tree (usually you install **from** template **into** a new clone).
3. **Add Dokploy layout** (recommended, helpdesk-style):

```text
repo-root/
  compose/
    docker-compose.yml              # base: app + db
    docker-compose.dev.yml          # local ports
    docker-compose.staging.yml      # Traefik + dokploy-network
    docker-compose.prod.yml
    .env.example
  docker/
    Dockerfile.app                  # API + dashboard SPA
    docker-entrypoint.sh            # prisma migrate deploy
  .dockerignore                     # smaller build context
```

**Canonical templates** (before install) live in:

- `template-kit/devops/compose/`
- `template-kit/devops/docker/`

When you run `template:install` with `--database postgres` and apps `dashboard,api`, the installer copies these to the paths above.

4. **GitHub Actions** (three-branch flow):

- `.github/workflows/ci.yml` — runs on `development`, `staging`, `main` + PRs
- `.github/workflows/deploy-staging.yml` — after CI on `staging` → Dokploy webhook
- `.github/workflows/deploy-production.yml` — after CI on `main` → Dokploy webhook

Templates: `template-kit/devops/github-workflows/ci.template.yml`, `deploy-staging.template.yml`, `deploy-production.template.yml`.

5. Mark the repo as a **GitHub Template** in repository settings.

---

## Phase C — Spin up a new product

```bash
# From RozeBud or template repo root
bun run template:install -- \
  --target ../my-product \
  --name "My Product" \
  --slug my-product \
  --topology split \
  --database postgres \
  --apps dashboard,api,marketing,mobile \
  --ci-branches main,staging,development \
  --copy-blueprint
```

Then:

1. Read `CONTEXT.md` and `AGENTS.md` in the new repo.
2. Copy `.cursor/agents`, `.cursor/skills` from RozeBud if needed.
3. `bun install` → `docker compose up -d` (local DB) **or** full stack via `compose/` (see [compose/README.md](../../compose/README.md)).
4. Set `compose/.env` and Dokploy env vars per environment.
5. Configure GitHub Environments `staging` and `production` with `DOKPLOY_WEBHOOK_URL`.

Detail: [docs/template-kit.md](../template-kit.md) and [template-kit/MANIFEST.json](../../template-kit/MANIFEST.json).

---

## How pieces connect

```mermaid
flowchart TB
  subgraph kit [template-kit]
    TK_AI[ai templates]
    TK_CURSOR[cursor rules]
    TK_COMPOSE[devops/compose]
    TK_DOCKER[devops/docker]
    TK_GHA[github-workflows]
  end

  subgraph install [template:install]
    OUT_AGENTS[AGENTS.md CONTEXT.md]
    OUT_CURSOR[.cursor/rules]
    OUT_COMPOSE[compose/]
    OUT_DOCKER[docker/ + .dockerignore]
    OUT_CI[.github/workflows]
  end

  subgraph product [New product repo]
    APPS[apps/dashboard api mobile ...]
    PKGS[packages/ + product-core]
    DOCS[docs/deployment manual]
  end

  kit --> install --> product
```

| Piece                                             | Installed by CLI?                | Manual copy?                                          |
| ------------------------------------------------- | -------------------------------- | ----------------------------------------------------- |
| `AGENTS.md`, `CONTEXT.md`, core `.cursor/rules`   | Yes                              | —                                                     |
| `compose/`, `docker/`, `.dockerignore`            | Yes (postgres + api + dashboard) | Or copy from `template-kit/devops/`                   |
| `ci.yml`, deploy workflows                        | Yes (same flags)                 | helpdesk reference: `helpdesk-app/.github/workflows/` |
| `domain-driven-architecture/`, `docs/deployment/` | No                               | Copy in Phase A                                       |
| `.cursor/agents`, Mastra commands                 | No                               | From RozeBud when needed                              |
| Golden packages (KB, payments)                    | No                               | Copy or scaffold from `template-kit/packages/`        |

---

## Docker & Dokploy (short)

| Topic                                                         | Where to read                                                                                                             |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `compose/` overlays (dev / staging / prod)                    | [compose/README.md](../../compose/README.md)         |
| Dokploy caveats (no `-p`, no `container_name`, env whitelist) | [dokploy-production-setup.md](../deployment/dokploy-production-setup.md) |
| Terminal, seed, `/bin/sh`                                     | [dokploy-seeding-and-shell.md](../deployment/dokploy-seeding-and-shell.md)                                                  |
| Mobile OTA (MinIO, expo-open-ota)                             | [mobile CI roadmap](../manual/16-mobile-cicd-roadmap.md)                                                               |

**Reference implementation:** `c:\NextJSProjects\helpdesk-app\compose` and `docker` (same layout we template in `template-kit/devops/`).

---

## RozeBud vs template default

|             | RozeBud today                             | Template / helpdesk-style            |
| ----------- | ----------------------------------------- | ------------------------------------ |
| Product app | `apps/web` monolith                       | `apps/dashboard` + `apps/api`        |
| Local DB    | Root `docker-compose.yml` (pgvector only) | `compose/` + optional dev DB at root |
| Deploy      | Evolving                                  | `compose/` + Dokploy + GHA webhooks  |

See [14-rozebud-divergences.md](../domain-driven-architecture/14-rozebud-divergences.md).

---

## Checklist — template repo ready

- [ ] `template-kit/` present and `MANIFEST.json` current
- [ ] `docs/scaffold/` + `docs/deployment/` complete
- [ ] `compose/` + `docker/` + `.dockerignore` in template **or** installed via `template:install`
- [ ] Default branches documented: `development`, `staging`, `main`
- [ ] GitHub Environments + Dokploy webhooks documented
- [ ] No secrets in Git; `compose/.env.example` only

---

## Related

- [branches-ci-and-environments.md](./branches-ci-and-environments.md)
- [domain-driven-architecture/13-scaffold-template-kit.md](../domain-driven-architecture/13-scaffold-template-kit.md)
- [domain-driven-architecture/12-docker-compose-deploy.md](../domain-driven-architecture/12-docker-compose-deploy.md)
