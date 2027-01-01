# GHCR + Dokploy deploy runbook (ConMon production)

## Goal

Step-by-step **operations** for **ConMon product** production: GitHub Actions builds and pushes the app image to GHCR; Dokploy on the VPS **pulls** and starts containers — no on-server `docker build` for `your-app-production`.

**Concept and rationale:** [github-actions-cicd.md](./github-actions-cicd.md) · [dokploy-production-setup.md](./dokploy-production-setup.md) · **Local gate:** [ci-local](../testing/ci-local.md).

## What this runbook covers

| Surface | Deploy model |
| ------- | ------------ |
| **Product production** (`app` + PowerSync stack) | CI → GHCR → Dokploy pull (`your-app-production`), branch **`master`** |
| **`development` hosted** | Optional `deploy-development.yml` → VPS **build** (if enabled) |
| **Marketing** (`your-marketing-app`) | Separate Dokploy Application; **not** GHCR — still `Dockerfile.marketing` build on VPS |

## Forks and public clones

You do not need Dokploy or GHCR to run locally. To avoid failed deploy workflows on a fork, disable [`.github/workflows/deploy-development.yml`](../../.github/workflows/deploy-development.yml) and [`deploy-production.yml`](../../.github/workflows/deploy-production.yml), or leave GitHub Environment secrets unset. Override the Compose `image:` in [`compose/docker-compose.prod.yml`](../../compose/docker-compose.prod.yml) with your registry path.

## What ships today

| Artifact | Source |
| -------- | ------ |
| Image tags | `ghcr.io/YOUR_GITHUB_ORG/YOUR_REPO:master` and `:sha-<short>` from [`.github/workflows/deploy-production.yml`](../../.github/workflows/deploy-production.yml) |
| Dockerfile | [`docker/Dockerfile.app`](../../docker/Dockerfile.app) |
| Compose on Dokploy | [`compose/docker-compose.yml`](../../compose/docker-compose.yml) + [`compose/docker-compose.prod.yml`](../../compose/docker-compose.prod.yml) — `app` uses `image:` + `pull_policy: always` |
| Dokploy app | `your-app-production` (branch `master`) |

## End-to-end flow

```mermaid
sequenceDiagram
    participant Dev as Developer
    participant GH as GitHub
    participant CI as ci.yml
    participant Deploy as deploy-production.yml
    participant Reg as GHCR
    participant Dok as Dokploy_VPS
    Dev->>GH: merge_to_master
    GH->>CI: validate-and-build + unit-tests
    CI-->>Deploy: workflow_run success
    Deploy->>Deploy: docker_build_Dockerfile_app
    Deploy->>Reg: push master and sha tags
    Deploy->>Dok: webhook or API
    Dok->>Reg: compose pull
    Dok->>Dok: up no-build
```

## One-time setup

### 1. Dokploy — `your-app-production`

1. Compose app connected to this repo, branch **`master`**.
2. Overlays: `compose/docker-compose.yml` + `compose/docker-compose.prod.yml`.
3. Environment variables per [dokploy-production-setup.md](./dokploy-production-setup.md) and base compose `environment` whitelist.
4. **Advanced → Custom command** — must start with **`compose`** (Dokploy prepends `docker `). **Do not** use `-p` on Dokploy.

```bash
compose -f compose/docker-compose.yml -f compose/docker-compose.prod.yml up -d --pull always --no-build --remove-orphans --force-recreate
```

5. Optional env: `APP_IMAGE_TAG=master` (default in overlay). Pin `sha-<short>` to roll back.
6. Traefik hosts: `app.mydomain.com`, `sync.mydomain.com`.

### 2. GHCR

1. After first successful **Deploy Production** workflow, confirm package under GitHub **Packages**.
2. If **private**, configure Dokploy registry login to `ghcr.io` with `read:packages`.

### 3. GitHub Environment `production`

| Secret | Purpose |
| ------ | ------- |
| `DOKPLOY_WEBHOOK_URL` | Webhook from `your-app-production` → Deployments tab |
| `DOKPLOY_API_URL`, `DOKPLOY_API_KEY`, `DOKPLOY_COMPOSE_ID` | Optional API deploy instead of webhook |

Workflow already sets `permissions.packages: write` for GHCR push.

### 4. First deploy smoke test

1. `git fetch origin master && bun run ci:local` locally.
2. Merge to **`master`**; wait for **CI** green.
3. **Deploy Production** runs automatically (`workflow_run`); or re-run manually from Actions.
4. Dokploy logs should show **pull**, not a long `Dockerfile.app` build on the VPS.
5. `GET https://app.mydomain.com/api/health` → `{"status":"ok"}`.

## Day-to-day (`development` → `master`)

1. Integrate on **`development`**.
2. Before merge: **`bun run ci:local`** ([ci-local](../testing/ci-local.md)).
3. Merge to **`master`** → CI → GHCR push → Dokploy pull.
4. E2E on Actions only when repo variable **`E2E_ENABLED=true`**; otherwise run Playwright locally before risky releases.

## Rollback

| Method | Steps |
| ------ | ----- |
| Pin digest tag | Set `APP_IMAGE_TAG=sha-<short>` in Dokploy → redeploy |
| Resume latest | Set `APP_IMAGE_TAG=master` after a fixed build is on GHCR |

Production keeps the **previous** image until a new pull succeeds.

## Troubleshooting

| Symptom | Action |
| ------- | ------ |
| Build-and-push **No space left on device** | Workflow uses `free-disk-space`; re-run job |
| Dokploy **Branch Not Match** | Send `X-GitHub-Event: push`; check branch is `master` in webhook payload |
| Pull auth failed | GHCR login on Dokploy for private packages |
| Still building on VPS | Custom command must include `--no-build`; prod overlay must set `image:` |
| Superseded deploy skipped | Expected when a newer commit is on `master` — see deploy workflow head-check |

## Checklist — first GHCR production deploy

- [ ] Dokploy custom command uses `--pull always --no-build`
- [ ] `compose/docker-compose.prod.yml` has GHCR `image:` line
- [ ] GitHub `production` environment secrets set
- [ ] **Deploy Production** succeeded once; package visible on GHCR
- [ ] Health check passes on production URL