# GitHub Actions CI/CD

> **ConMon:** [`ci.yml`](../../.github/workflows/ci.yml) (lint, typecheck, build, unit tests; E2E when `E2E_ENABLED=true`), [`deploy-development.yml`](../../.github/workflows/deploy-development.yml) (VPS build on `development`), [`deploy-production.yml`](../../.github/workflows/deploy-production.yml) (**GHCR** build-push + Dokploy pull on **`master`**). Local gate: [`docs/testing/ci-local.md`](../testing/ci-local.md). Runbook: [ghcr-dokploy-deploy.md](./ghcr-dokploy-deploy.md). No `staging` branch — integrate on **`development`**. See [product/deployment.md](../product/deployment.md).

## Goal

Automate test, build, and **deploy to Dokploy** for **your-product** on example.com — webhook-first after CI passes.

## Definition — CI vs CD

| Term | Meaning | This repo |
|------|---------|-----------|
| **CI** | Test + build on every change | [`ci.yml`](../.github/workflows/ci.yml) |
| **CD** | Deploy after CI passes | [`deploy-staging.yml`](../.github/workflows/deploy-staging.yml), [`deploy-production.yml`](../.github/workflows/deploy-production.yml) |

**Simple analogy:** CI is the quality inspection line; CD is shipping the product after inspection passes.

## Pipeline diagram

```mermaid
flowchart LR
  PR[Pull request] --> CI[ci.yml]
  MergeStaging[Merge to staging] --> CI
  CI -->|success workflow_run| DeployS[deploy-staging.yml]
  DeployS -->|POST webhook| DokployS[your-app-staging]
  MergeMain[Merge to main] --> CI
  CI -->|success workflow_run| DeployP[deploy-production.yml]
  DeployP -->|POST webhook| DokployP[your-app-production]
```

## CI workflow (`ci.yml`)

**Triggers:** PRs; push to `main`, `staging`, `development`.

**Jobs:**

1. **validate-and-build** — Turbo: lint, typecheck, build (affected packages), unit/component tests.
2. **e2e** — Playwright on push to `main` or `staging` only.

**Concurrency:** `ci-${{ github.ref }}` with `cancel-in-progress` — saves minutes on rapid pushes.

## CD workflow — webhook-first (chosen)

### Why webhook over SSH?

| Strategy | Pros | Cons |
|----------|------|------|
| **Webhook** (primary) | No SSH key in GitHub; Dokploy owns build/deploy | Webhook URL is a secret |
| **SSH + git pull** (fallback) | Full shell control | Key management; you maintain deploy script |
| **CI → GHCR → pull** | Immutable images, best rollback | More setup |

### Trigger: `workflow_run`

Deploy runs **only after** CI workflow completes successfully on the same branch:

```yaml
on:
  workflow_run:
    workflows: [CI]
    types: [completed]
    branches: [staging]  # or main for production
```

Job condition:

```yaml
if: github.event.workflow_run.conclusion == 'success'
```

### Webhook request anatomy

Dokploy expects a GitHub-shaped push event:

| Header / field | Value |
|----------------|-------|
| `X-GitHub-Event` | `push` |
| `ref` | `refs/heads/staging` or `refs/heads/main` |
| `head_commit.id` | Short SHA |
| `repository.full_name` | `owner/your-product` |

**Test with curl:**

```bash
curl -X POST "$DOKPLOY_WEBHOOK_URL" \
  -H "Content-Type: application/json" \
  -H "X-GitHub-Event: push" \
  -d '{"ref":"refs/heads/staging","repository":{"full_name":"your-org/your-product"}}'
```

Expect HTTP 200. Missing `X-GitHub-Event` often causes **"Branch Not Match"**.

## GitHub setup

### Environments (one webhook per Dokploy app)

Repository → Settings → Environments:

| Environment | Secret | When to add | Optional protection |
|-------------|--------|-------------|---------------------|
| `staging` | `DOKPLOY_WEBHOOK_URL` | After first successful **staging** Dokploy deploy | None |
| `production` | `DOKPLOY_WEBHOOK_URL` | After **production** Dokploy app exists — **not** before | Required reviewers |

**Where to find each URL:** Dokploy → open the Compose app → **Deployments** tab → **Webhook URL**. Staging and production apps each have a **different** URL.

**Common mistake:** Using the staging webhook for both GitHub Environments. Production deploys would rebuild the wrong Dokploy app (or fail branch matching).

### Staging-only webhook is OK at first

If only `staging` has `DOKPLOY_WEBHOOK_URL` configured:

- Pushes to **`staging`** → CI → `deploy-staging.yml` → Dokploy redeploy ✅
- Pushes to **`main`** → CI → `deploy-production.yml` → **fails** until `production` Environment has its own secret ✅ (safe; no accidental prod deploy)

Add the production webhook when you create `your-app-production` on Dokploy — same Docker Compose flow as staging ([dokploy-production-setup.md](./dokploy-production-setup.md)).

### Secrets vs variables

| Store | Examples | Logged? |
|-------|----------|---------|
| **Secrets** | Webhook URL, API keys | Masked |
| **Variables** | Public staging API URL for mobile CI | Visible |

## SSH fallback (documented, not implemented)

If Dokploy is VPN-only and webhooks fail from GitHub:

```yaml
- uses: appleboy/ssh-action@v1
  with:
    host: ${{ secrets.DOKPLOY_SSH_HOST }}
    username: ${{ secrets.DOKPLOY_SSH_USER }}
    key: ${{ secrets.DOKPLOY_SSH_KEY }}
    script: |
      cd /path/to/your-product
      git pull origin staging
      docker compose -f compose/docker-compose.yml \
        -f compose/docker-compose.staging.yml up -d --build
```

You have an SSH key on the VPS — keep as backup; webhook remains primary.

## Workflow file layout

```
.github/workflows/
├── ci.yml
├── deploy-staging.yml
├── deploy-production.yml
├── codeql-analysis.yml
└── gitleaks.yml
```

Future: `mobile-android.yml`, `mobile-ota.yml`, `desktop-tauri.yml` (separate cadence).

## Path filters (future)

```yaml
paths:
  - 'apps/api/**'
  - 'apps/dashboard/**'
  - 'packages/shared/**'
  - 'docker/**'
  - 'compose/**'
```

Mobile-only commits should not redeploy API — add when mobile CI exists.

## Anti-patterns

| Anti-pattern | Why bad |
|--------------|---------|
| Deploy on every branch | Uncontrolled exposure |
| Secrets in workflow YAML | Permanent in Git history |
| Deploy before tests | Broken migrations in prod |
| iOS build every PR | Burns macOS minutes |

## Hands-on

1. Create GitHub Environment **`staging`**; add `DOKPLOY_WEBHOOK_URL` from Dokploy `your-app-staging`.
2. Push to `staging`; confirm CI runs, then `deploy-staging.yml` triggers Dokploy.
3. After staging is stable, create `your-app-production` on Dokploy (same Compose type, `main` branch).
4. Create GitHub Environment **`production`** with the **production** app's webhook URL (not staging's).

## What to do next

- [Branch promotion and hosts](../product/deployment.md)
- [Dokploy production setup](./dokploy-production-setup.md)

## Checklist

- [ ] CI runs on all PRs.
- [ ] Deploy uses `workflow_run` after success.
- [ ] Staging webhook in GitHub Environment `staging` only.
- [ ] Production webhook added later, in Environment `production` (separate Dokploy URL).
- [ ] I can test webhook with curl.
