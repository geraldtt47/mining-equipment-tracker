# Dokploy production setup (ConMon)

Operational checklist for production (example hosts): app `https://app.mydomain.com`, marketing `https://mydomain.com`, PowerSync `https://sync.mydomain.com`. DNS A records for all three hosts should point at the VPS.

## 1. Create Dokploy application

1. Dokploy → **Create application** → name: `your-app-production`
2. Source: GitHub repo `asset-conmon-tracker` (or your fork)
3. Branch: `master`
4. Build type: **Docker Compose**
5. Compose files (relative to repo root):
   - `compose/docker-compose.yml`
   - `compose/docker-compose.prod.yml`

## 2. Network

Confirm external network `dokploy-network` exists on the VPS (Traefik). The prod overlay attaches **app** and **powersync** to that network (Traefik). Postgres and `powersync-db-init` stay on the Compose **default** network and use hostname `your-app-production-postgres` so they do not hit another stack’s `db` on `dokploy-network` (both environments use user `conmon`).

## 3. Environment variables

Set in Dokploy (never commit secrets):

| Variable                        | Value                                                                                                                                  |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `NODE_ENV`                      | `production`                                                                                                                           |
| `PORT`                          | `3000`                                                                                                                                 |
| `DATABASE_URL`                  | _(auto from compose if using bundled `db` service)_                                                                                    |
| `POSTGRES_USER`                 | strong username                                                                                                                        |
| `POSTGRES_PASSWORD`             | strong password                                                                                                                        |
| `POSTGRES_DB`                   | `conmon_db`                                                                                                                            |
| `BETTER_AUTH_SECRET`            | `openssl rand -hex 32`                                                                                                                 |
| `BETTER_AUTH_URL`               | `https://app.mydomain.com`                                                                                                 |
| `CLIENT_ORIGIN`                 | `https://app.mydomain.com`                                                                                                 |
| `SMTP_HOST`                     | `mail.mydomain.com`                                                                                                               |
| `SMTP_PORT`                     | `465`                                                                                                                                  |
| `SMTP_SECURE`                   | `true`                                                                                                                                 |
| `SMTP_USER`                     | `noreply@mydomain.com`                                                                                                     |
| `SMTP_PASS`                     | mailbox password                                                                                                                       |
| `EMAIL_FROM`                    | `ConMon <noreply@mydomain.com>`                                                                                            |
| `MINIO_ENDPOINT`                | shared MinIO hostname                                                                                                                  |
| `MINIO_PORT`                    | `443` (or your Traefik port)                                                                                                           |
| `MINIO_ACCESS_KEY`              | scoped access key                                                                                                                      |
| `MINIO_SECRET_KEY`              | scoped secret                                                                                                                          |
| `MINIO_BUCKET_NAME`             | `conmon-inspections`                                                                                                                   |
| `MINIO_REGION`                  | `us-east-1`                                                                                                                            |
| `MINIO_USE_SSL`                 | `true`                                                                                                                                 |
| `MINIO_FORCE_PATH_STYLE`        | `true`                                                                                                                                 |
| `POWERSYNC_URL`                 | `https://sync.mydomain.com`                                                                                                |
| `POWERSYNC_JWT_ISS`             | `https://app.mydomain.com`                                                                                                 |
| `POWERSYNC_JWT_AUD`             | `powersync`                                                                                                                            |
| `POWERSYNC_JWT_PRIVATE_KEY_B64` | RSA PKCS8 PEM, base64 single line (generate once; keep stable)                                                                         |
| `PS_SOURCE_URI`                 | Optional. Same DB as the API (`conmon_db`, same `POSTGRES_*` password). Omit so Compose builds it. Never a different password.         |
| `PS_STORAGE_URI`                | Optional. Database name **`powersync`**, same user/password as source. Omit so Compose builds it.                                      |
| `PS_JWKS_URI`                   | `http://app:3000/api/powersync/keys` (Docker network only — not the public `https://app.mydomain.com/...` URL). |
| `PS_AUTH_AUD`                   | `powersync`                                                                                                                            |
| `OPENAI_API_KEY`                | OpenAI key for embeddings / AI query / `seed:mining-demo:full --vectorize`                                                             |

URI vs `DATABASE_URL`, JWKS flow, and Dokploy domain ports: [powersync-configuration.md](./powersync-configuration.md). Do **not** store the private key in MinIO. Do not leave `PS_JWKS_URI` empty.

Do **not** set `SEED_*` for routine deploys. Do **not** set `VITE_POWERSYNC_URL` on the Docker build.

**`your-app-development`:** same table with `BETTER_AUTH_URL` / `CLIENT_ORIGIN` / `POWERSYNC_JWT_ISS` = `https://staging-app.mydomain.com` and `POWERSYNC_URL` = `https://sync.staging-app.mydomain.com`.

Generate a **separate** JWT PEM for this environment (keep the file off git; paste base64 into Dokploy). Commands: [powersync-configuration.md](./powersync-configuration.md).

## 4. Add Domains (if the UI requires it)

Public HTTPS is **443** (Traefik). Dokploy’s domain **container port** is the process inside the container:

| Host                            | Service                                   | Container port |
| ------------------------------- | ----------------------------------------- | -------------- |
| `mydomain.com`      | `your-marketing-app` (separate Application) | **3000**       |
| `app.mydomain.com`  | `app`                                     | **3000**       |
| `sync.mydomain.com` | `powersync`                               | **8080**       |

[`compose/docker-compose.prod.yml`](../../compose/docker-compose.prod.yml) already has Traefik `Host()` labels. If the sync host already works after deploy, skip a second UI domain (duplicate routers). If you add a row anyway, attach the sync host to **`powersync`**, port **8080** — not `app`, not 443.

`your-app-development`: `staging-app.mydomain.com` → `app` / 3000; `sync.staging-app.mydomain.com` → `powersync` / 8080.

## 5. GitHub webhook (post-CI deploy)

1. GitHub → repo → **Settings** → **Environments** → `production`
2. Add secret `DOKPLOY_WEBHOOK_URL` from Dokploy app → **Deployments** → **Webhook URL**
3. **Enable Auto Deploy** on `your-app-production` — Dokploy rejects webhook POSTs with `400 Automatic deployments are disabled` when this is off.

### Avoid cancelled / double deploys

A push to `master` can start **two** Dokploy builds:

| Trigger                                    | When                |
| ------------------------------------------ | ------------------- |
| Dokploy **GitHub App** (push)              | Immediately on push |
| **GitHub Actions** `deploy-production.yml` | After CI is green (GHCR push + Dokploy pull) |

The second build **cancels** the first.

**Rapid pushes** (several commits to `master` before the first Docker build finishes) cause the same problem: each green CI run triggers another Dokploy build and cancels the previous one. The **`deploy-production.yml`** deploy job **skips** when a newer commit is already on `master`, so only the latest green CI deploys. Production images are built on GitHub Actions and **pulled** on the VPS (see [ghcr-dokploy-deploy.md](./ghcr-dokploy-deploy.md)).

**Recommended (CI-gated deploy only) — do not use Watch Paths:**

Watch Paths are fragile with the GHA deployment webhook (HTTP **301** `Watch Paths Not Match` if the path is mis-entered or the synthetic payload does not match). Use **Trigger Type** instead:

1. **Auto Deploy:** ON (required for the GHA webhook).
2. **Trigger Type:** **`tag`** (not `push`) — the GitHub App will **not** deploy on branch pushes; only the GHA webhook deploys after CI.
3. **Watch Paths:** **leave empty** (remove all entries). If any path remains, clear the list and click **Save**.
4. Do **not** click **Deploy** in Dokploy while a build is already running (~15–20 min).
5. After CI is green on the commit you want live, re-run **Actions → Deploy Production** (or use **workflow_dispatch** on that workflow).

**Right now (if builds keep cancelling):**

1. In Dokploy → `your-app-production` → **General**: **Trigger Type = tag**, **Watch Paths = empty**, **Auto Deploy = ON**.
2. Cancel any queued/running Dokploy builds except one.
3. Do **not** push new commits until that build finishes.
4. If CI already passed on latest `master`, use **Actions → Deploy Production → Run workflow** (GHCR build + Dokploy, no new push).

**Watch Paths UI (if you ever use them):** type one path per row (e.g. `dokploy.ci-deploy`), click the **+** button, then **Save**. Do **not** paste a JSON array like `[".dokploy-deploy-trigger"]` as a single entry.

**Optional — Dokploy API (most reliable):** add GitHub `production` secrets `DOKPLOY_API_URL`, `DOKPLOY_API_KEY`, `DOKPLOY_COMPOSE_ID`. The deploy job calls `POST /api/compose.deploy` and bypasses watch-path validation. Generate the API key in Dokploy → Profile → API/CLI; find `composeId` in the compose app URL or via `GET /api/project.all`.

Deploy is triggered from [`.github/workflows/deploy-production.yml`](../../.github/workflows/deploy-production.yml) after CI succeeds on `master` (`workflow_run`).

### MinIO (shared `s3.mydomain.com`)

Deploy the **MinIO compose** (`minio-object-storage`) so containers are running before photo seed.

| Variable                 | Production value                       |
| ------------------------ | -------------------------------------- |
| `MINIO_ENDPOINT`         | `s3.mydomain.com` (hostname only) |
| `MINIO_PORT`             | **`443`** (Traefik HTTPS — not `9000`) |
| `MINIO_USE_SSL`          | `true`                                 |
| `MINIO_FORCE_PATH_STYLE` | `true`                                 |
| `MINIO_BUCKET_NAME`      | `conmon-inspections`                   |

`ECONNREFUSED` during seed → MinIO down or wrong port. Seed without photos: `bun run seed:mining-demo:no-photos`.

### Build appears stuck at `api:build` / `tsc`

After clone, Dokploy runs `docker compose ... up -d --build`. Turbo logs stop updating at:

```text
api:build: $ tsc -p tsconfig.app.json
```

That is **normal** — `tsc` emits no progress lines. On a small VPS the step often takes **3–15 minutes** with a frozen log. Do not cancel unless it has been **>25 minutes** with no new lines.

| Symptom                          | Likely cause                                              |
| -------------------------------- | --------------------------------------------------------- |
| Silent 5–15 min then continues   | Normal — wait                                             |
| Exit / `Killed` / build restarts | VPS RAM — need **≥4 GB** for Docker build, or enable swap |
| Never progresses >25 min         | Check Dokploy host `free -h`, `df -h`, Docker logs        |

Full first deploy (no layer cache): **~15–25 min**. Cached rebuilds: **~5–10 min**.

### Container log errors (after deploy)

| Log                                                      | Severity                      | Action                                                                                               |
| -------------------------------------------------------- | ----------------------------- | ---------------------------------------------------------------------------------------------------- |
| `[storage-quota] Failed to check MinIO` + `ECONNREFUSED` | Warning — API still runs      | Set MinIO env (table above). Deploy `minio-object-storage`. Restart `app`.                           |
| `Connection terminated unexpectedly` then restart        | Crash — pg-boss lost Postgres | Check `db` container logs in Dokploy. Ensure Postgres has RAM. App auto-restarts (`unless-stopped`). |
| `ConMon API listening` + `[pg-boss] started`             | Healthy                       | Run health check below.                                                                              |

## 6. First deploy verification

After deploy completes:

```bash
curl -s https://app.mydomain.com/api/health
# {"status":"ok","service":"conmon-api"}

curl -sI https://app.mydomain.com/login
# HTTP 200, valid TLS

curl -sI https://sync.mydomain.com
# TLS from PowerSync, not Traefik default

curl -s https://app.mydomain.com/api/powersync/keys
# {"keys":[...]}
```

## 7. Demo seed (live testing)

**Decision guide (first deploy vs update, clean vs revectorize):** [mining-demo-seed.md § Production rollout guide](../product/mining-demo-seed.md#production-rollout-guide)

Add **temporary** `SEED_*` vars in Dokploy (strong passwords — not `password123`):

- `SEED_ADMIN_*`, `SEED_MANAGER_*`, `SEED_ARTISAN_*`, `SEED_ORG_*`

Dokploy → app container terminal.

**First-time demo** (no mining data yet):

```bash
cd /app/packages/database
bunx prisma migrate deploy   # optional — entrypoint already runs this on start
cd /app
bun run seed:mining-demo:full
```

**Update after deploy** (demo already seeded — avatars, AI knowledge, embedding text):

```bash
cd /app
bun run seed:mining-demo
bun run seed:mining-demo:revectorize
```

Do **not** run `seed:mining-demo:clean` unless you intend to wipe all demo sites and users.

If `migrate deploy` fails with missing `DATABASE_URL` on an **older image**, build `DATABASE_URL` from `POSTGRES_*` first:

```bash
export DATABASE_URL=$(bun -e "
  const u = encodeURIComponent(process.env.POSTGRES_USER);
  const p = encodeURIComponent(process.env.POSTGRES_PASSWORD);
  const d = encodeURIComponent(process.env.POSTGRES_DB);
  const host = process.env.POSTGRES_HOST ?? 'db';
  const port = process.env.POSTGRES_PORT ?? '5432';
  console.log(\`postgresql://\${u}:\${p}@\${host}:\${port}/\${d}?schema=public\`);
")
cd /app/packages/database && bunx prisma migrate deploy
```

Seed scripts under `apps/api/scripts/` already set `DATABASE_URL` from `POSTGRES_*`; you can skip manual migrate if `/api/health` is OK.

`seed:mining-demo:full` loads the 4-site mining demo (photos + vectorize; needs `OPENAI_API_KEY` in Dokploy **and** in [`compose/docker-compose.yml`](../../compose/docker-compose.yml) — redeploy after adding the key). Verify inside the app container:

```bash
printenv OPENAI_API_KEY | wc -c
# Should be > 1 (non-empty). If 0, add OPENAI_API_KEY to compose env whitelist and redeploy.
```

For the smaller org + role bootstrap, use `bun run seed:demo` instead.

Verify login for each role:

| Role    | Home route             |
| ------- | ---------------------- |
| Admin   | `/admin/overview`      |
| Manager | `/manager/dashboard`   |
| Artisan | `/artisan/assignments` |

If passwords were changed in Dokploy after users already exist, run `bun run seed:sync-passwords` instead of plain `bun run seed`.

## 8. End demo (strip Manager + Artisan)

```bash
cd /app
bun run seed:strip-demo
```

Optional: set `SEED_STRIP_REVOKE_ADMIN_SESSIONS=1` before strip to force Admin re-login.

Then remove `SEED_MANAGER_*` and `SEED_ARTISAN_*` from Dokploy env (keep long-lived app vars).

`bun run seed:admin-only` is an alias for `seed:strip-demo`.

## 9. Mailbox

Create `noreply@mydomain.com` on `mail.mydomain.com` (SMTP 465) before testing invitation or password-reset email in production.

## Related

- [deployment.md](../product/deployment.md)
- [troubleshooting-vps-builds.md](./troubleshooting-vps-builds.md) — OOM, cancelled builds, CX33 memory limits
- [dokploy-seeding-and-shell.md](./dokploy-seeding-and-shell.md)
