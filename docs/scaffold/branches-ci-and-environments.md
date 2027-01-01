# Branches, CI/CD, and environments

A plain-language guide for **new developers** and operators: why we use three Git branches, what runs in GitHub Actions, and how code reaches **staging** and **production** on Dokploy.

**Reference workflows:** `c:\NextJSProjects\helpdesk-app\.github\workflows\` (`ci.yml`, `deploy-staging.yml`, `deploy-production.yml`).  
**Templates in this repo:** `template-kit/devops/github-workflows/`.

---

## The three branches (definition)

| Branch | Role | Simple analogy |
|--------|------|----------------|
| **`development`** | Daily integration; feature branches merge here first | Team draft notebook |
| **`staging`** | Pre-production; deploys to staging URLs for QA | Dress rehearsal |
| **`main`** | Production-ready; deploys to live customer URLs | Opening night |

You **do not** deploy to customers from `development`. You **do** run CI on all three so broken code is caught early.

---

## What each branch controls (and what it does not)

### Git branches control

- Which commit **GitHub Actions** builds when you push
- Which **Dokploy app** gets a webhook after CI (staging vs production)
- Which **hostname** Traefik serves (via compose overlay + env vars)

### Git branches do **not** control

- **Expo mobile** API URL on your laptop — that is `apps/mobile/.env.local` (see root [README.md](../../README.md))
- **Desktop** install paths — separate release pipeline (out of ConMon MVP scope)
- **Marketing site** if it is a **separate** Dokploy app — may track `staging`/`main` with its own compose project

---

## End-to-end flow (picture)

```mermaid
sequenceDiagram
  participant Dev as Developer
  participant GH as GitHub
  participant CI as Workflow CI
  participant DS as Deploy Staging
  participant DP as Deploy Production
  participant Dok as Dokploy VPS

  Dev->>GH: PR → development
  GH->>CI: pull_request
  CI->>CI: lint typecheck build

  Dev->>GH: merge → staging
  GH->>CI: push staging
  CI->>CI: lint typecheck build e2e optional
  CI-->>DS: workflow_run success
  DS->>Dok: POST webhook staging app
  Dok->>Dok: docker compose up --build

  Dev->>GH: merge staging → main
  GH->>CI: push main
  CI-->>DP: workflow_run success
  DP->>Dok: POST webhook production app
```

---

## Workflow 1: `CI` (every push and PR)

**Purpose:** Prove the monorepo still builds before anything deploys.

**Triggers:**

- `push` to `development`, `staging`, `main`
- Every `pull_request`

**Typical jobs:**

1. Install Bun dependencies (`bun install --frozen-lockfile`)
2. Turbo: lint, typecheck, build **affected** packages (faster than building everything)
3. `bun run sync:ai-docs` — Cursor/Copilot instruction pairs stay in sync
4. **Optional E2E** on push to `staging` and `main` only (Playwright)

**New developer tip:** If CI fails on your PR, fix it before asking for review. Pre-commit Husky runs ESLint on staged files locally; CI runs the full gate.

---

## Workflow 2: `Deploy Staging` (branch `staging` only)

**Purpose:** Deploy to **staging** after CI succeeds — not on every commit to `development`.

**Trigger:** `workflow_run` when workflow **CI** completes successfully **and** the head branch was `staging`.

**GitHub Environment:** `staging`  
**Secret:** `DOKPLOY_WEBHOOK_URL` — unique per Dokploy app (staging stack).

**What Dokploy does:** Pulls Git at branch `staging`, runs Compose with:

```bash
docker compose -f compose/docker-compose.yml -f compose/docker-compose.staging.yml up -d --build
```

(Dokploy UI configures the exact command; **do not** pass `-p` manually — see [dokploy-production-setup.md](../deployment/dokploy-production-setup.md).)

**Staging URLs (example — replace with yours):**

| Surface | Example host |
|---------|----------------|
| Product API + SPA | `https://staging-app.example.com` |
| Marketing | `https://staging.example.com` (often separate app) |

Set `BETTER_AUTH_URL` and `CLIENT_ORIGIN` in Dokploy to match the staging hostname.

---

## Workflow 3: `Deploy Production` (branch `main` only)

Same pattern as staging, but:

- Head branch must be **`main`**
- GitHub Environment: **`production`**
- Different `DOKPLOY_WEBHOOK_URL` and Dokploy app
- Compose overlay: `docker-compose.prod.yml`
- Hostname e.g. `https://app.example.com`

**Promotion habit:** Merge `staging` → `main` only after QA on staging. Hotfixes can target `main` with team agreement and still require CI green.

---

## Branch ↔ Dokploy ↔ secrets matrix

| Git branch | CI runs? | Auto-deploy? | GitHub Environment | Dokploy app (example name) | Compose overlay |
|------------|----------|--------------|--------------------|----------------------------|-----------------|
| `development` | Yes | No | — | — | — |
| `staging` | Yes (+ E2E optional) | Yes, after CI | `staging` | `my-product-staging` | `docker-compose.staging.yml` |
| `main` | Yes (+ E2E optional) | Yes, after CI | `production` | `my-product-production` | `docker-compose.prod.yml` |

Full matrix (ConMon): [product/deployment.md](../product/deployment.md).

---

## GitHub Environments vs Dokploy apps

| Concept | Lives in | Holds |
|---------|----------|--------|
| **GitHub Environment** | github.com → Settings → Environments | `DOKPLOY_WEBHOOK_URL`, optional protection rules |
| **Dokploy app** | Your VPS | Git branch, compose files path, env vars, domains |

They are **paired** (staging env → staging Dokploy app) but **not the same system**. Rotating a webhook URL is a GitHub secret change; changing `BETTER_AUTH_SECRET` is Dokploy env + redeploy.

---

## Local development vs Docker (why two modes?)

| Mode | When | What runs |
|------|------|-----------|
| **Native** | Fast UI work | Vite `:5173` + API `:3000`, local Postgres in Docker or host |
| **Compose dev overlay** | “Like production” on laptop | Single container `:3000` serves API + built SPA |

See [README.md](../../README.md).

---

## Setting up a new repo (operator checklist)

1. Create GitHub repo with default branch `development` (or `main` — align with team; document choice).
2. Create branches `staging` and `main`; protect `main` (PR required).
3. Add workflows from `template:install` or copy from helpdesk / `template-kit/devops/github-workflows/`.
4. In GitHub → **Environments** → create `staging` and `production`; add `DOKPLOY_WEBHOOK_URL` each.
5. In Dokploy → two Compose apps, branches `staging` and `main`, compose path `compose/`, base + overlay files.
6. DNS A records for staging and production hosts → VPS IP.
7. First deploy: push to `staging`, watch CI then Deploy Staging, open staging URL.

---

## FAQ for new developers

**Why three branches if we only deploy two?**  
`development` absorbs messy integration without touching staging servers. Staging stays demo-ready for QA and clients.

**I pushed to `development` but staging didn’t update.**  
Expected. Only `staging` triggers the staging webhook.

**CI passed but deploy failed.**  
Check Deploy workflow logs (webhook HTTP code) and Dokploy build logs. Often env vars missing from `compose/docker-compose.yml` whitelist.

**Where is mobile OTA?**  
Separate services on Dokploy; not part of the API container. See [mobile CI roadmap](../manual/16-mobile-cicd-roadmap.md).

---

## Related

- [template-repository-and-new-monorepo.md](./template-repository-and-new-monorepo.md)
- [deployment/github-actions-cicd.md](../deployment/github-actions-cicd.md)
- [deployment/dokploy-production-setup.md](../deployment/dokploy-production-setup.md)
