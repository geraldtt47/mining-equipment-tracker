# ConMon — deployment

ConMon-specific Dokploy deployment guide. Guide index: [docs/deployment/README.md](../deployment/README.md). Dokploy layout: [dokploy-production-setup.md](../deployment/dokploy-production-setup.md).

## URLs and branches

| Branch            | Dokploy app                      | Public URL                                                                                         |
| ----------------- | -------------------------------- | -------------------------------------------------------------------------------------------------- |
| `main` / `master` | `your-app-production` (Compose)    | `https://app.mydomain.com` (app) · `https://sync.mydomain.com` (PowerSync) |
| `main` / `master` | `your-marketing-app` (Application) | `https://mydomain.com` (marketing landing)                                             |

**Hosted development:** not deployed for now — use local `bun dev` + `bun run docker:infra:up`. Legacy `your-app-development` on `*.mydomain.com` remains documented in compose overlays only if you re-enable it later.

**Single origin:** PWA and `/api/*` served from one Express container (port 3000). No `tracker-api` subdomain. The browser talks to PowerSync on the **sync** host (JWT), then uploads CRUD to `/api/powersync/upload` on the app host.

## Marketing site (`apps/marketing`)

Local dev: `bun run marketing:dev` → **http://localhost:3002** (Next.js landing only; no Payload CMS yet).

If the landing returns **500** with `Cannot find module './NNN.js'`, the Next dev cache is stale (often after switching between `next build` and `next dev`). Run `bun run marketing:repair` or `bun run --filter @repo/marketing clean` and start dev again.

| Variable                      | Purpose                                                                                                                     |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_PRODUCT_APP_URL` | Sign in / Open app links (default dev: `http://localhost:5173`; production product: `https://app.mydomain.com`) |

**Production marketing** — separate Dokploy **Application** (`your-marketing-app`), Dockerfile [`docker/Dockerfile.marketing`](../../docker/Dockerfile.marketing), branch `master`. Dokploy **Domains** container port **`3000`** (not 3002 dev / not 443). Sablier group: `asset-your-marketing-app-production` (15m idle).

| Variable                      | Production value                                                        |
| ----------------------------- | ----------------------------------------------------------------------- |
| `NEXT_PUBLIC_PRODUCT_APP_URL` | `https://app.mydomain.com` (build-time in Docker / Dokploy) |
| `PORT`                        | `3000`                                                                  |

## DNS (registrar)

A records are **hostnames only** — do not put `https://` in the record. Public HTTPS is port **443**. Dokploy **Add Domains** uses the **container** port (`app` **3000**, `powersync` **8080**) — see [powersync-configuration.md](../deployment/powersync-configuration.md#dokploy-domains-and-ports).

| Record                            | Value          |
| --------------------------------- | -------------- |
| `mydomain.com` A      | Dokploy VPS IP |
| `app.mydomain.com` A  | Same VPS IP    |
| `sync.mydomain.com` A | Same VPS IP    |

## CI/CD

GitHub Actions (`.github/workflows/`):

1. **`ci.yml`** — on PR and push to `development`, `main` / `master`:
   - **`validate-and-build`** — `lint:fast` (Oxlint + Oxfmt), typecheck, build (same Turbo filters as local `ci:local`) + `bun run sync:ai-docs`
   - **`unit-tests`** — mobile unit tests + coverage on web, api, domain packages, shared
   - **`e2e`** — **opt-in** when repo variable `E2E_ENABLED=true` (default **off** to save Actions minutes). When enabled: Docker infra, `e2e:db:setup`, Playwright chromium. Run E2E locally before risky merges or enable the variable temporarily.
2. **`deploy-development.yml`** — after CI success on `development` → Dokploy webhook (VPS build)
3. **`deploy-production.yml`** — after CI success on **`master`**: build-push `docker/Dockerfile.app` to **GHCR**, then Dokploy webhook or API (pull deploy, no VPS build). Manual re-run via **workflow_dispatch**. Runbook: [ghcr-dokploy-deploy.md](../deployment/ghcr-dokploy-deploy.md).

Before merging to **`master`**: `git fetch origin master && bun run ci:local` — [docs/testing/ci-local.md](../testing/ci-local.md).

### GitHub Environment secrets

| Environment   | Secret                |
| ------------- | --------------------- |
| `development` | `DOKPLOY_WEBHOOK_URL` |
| `production`  | `DOKPLOY_WEBHOOK_URL` |

Create in GitHub → Settings → Environments. Each Dokploy app has its own webhook URL.

## Docker Compose files

| File                                                                                     | Use                                                                          |
| ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| [`compose/docker-compose.yml`](../../compose/docker-compose.yml)                         | Base: app + Postgres + PowerSync                                             |
| [`compose/docker-compose.prod.yml`](../../compose/docker-compose.prod.yml)               | Traefik → `app.mydomain.com` and `sync.mydomain.com` |
| [`compose/docker-compose.development.yml`](../../compose/docker-compose.development.yml) | Traefik → `staging-app.mydomain.com` (optional hosted dev; not active)    |
| [`compose/docker-compose.local.yml`](../../compose/docker-compose.local.yml)             | Local ports + Mailpit + MinIO; PowerSync `8080` + `host.docker.internal`     |

**Dokploy production** (GHCR pull — set in Dokploy custom command; do not build on VPS):

```bash
compose -f compose/docker-compose.yml -f compose/docker-compose.prod.yml up -d --pull always --no-build --remove-orphans --force-recreate
```

(Dokploy **Advanced → Custom command** field starts with `compose`; Dokploy prepends `docker `.)

**Local infrastructure (recommended):**

```bash
bun run docker:infra:up          # Postgres :5434, Mailpit, MinIO, PowerSync; optional LocalStack (:4566, LOCALSTACK_ENABLED)
cd packages/database && bunx prisma migrate dev
bun run seed
bun dev                       # API :3000, web :5173
```

Port conflicts: see [compose/README.md](../../compose/README.md) and [docs/deployment/local-docker-port-conflicts.md](../deployment/local-docker-port-conflicts.md).

**Local full stack (containerized apps):**

```bash
docker compose -f compose/docker-compose.yml -f compose/docker-compose.local.yml up -d
```

## Production environment variables

After changing URLs, paste the non-comment lines from [`.env.production`](../../.env.production) into Dokploy → **your-app-production** → Environment (or use the variable table in [dokploy-production-setup.md](../deployment/dokploy-production-setup.md)). Keep secrets out of git.

```bash
NODE_ENV=production
PORT=3000
DATABASE_URL=postgresql://user:pass@db:5432/conmon_db?schema=public
BETTER_AUTH_SECRET=<openssl rand -hex 32>
BETTER_AUTH_URL=https://app.mydomain.com
CLIENT_ORIGIN=https://app.mydomain.com

# SMTP (production)
SMTP_HOST=mail.mydomain.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=noreply@mydomain.com
SMTP_PASS=<mailbox password>
EMAIL_FROM="ConMon <noreply@mydomain.com>"

# MinIO (shared instance on VPS)
MINIO_ENDPOINT=<shared-minio-hostname>
MINIO_PORT=443
MINIO_ACCESS_KEY=<scoped-access-key>
MINIO_SECRET_KEY=<scoped-secret>
MINIO_BUCKET_NAME=conmon-inspections
MINIO_REGION=us-east-1
MINIO_USE_SSL=true
MINIO_FORCE_PATH_STYLE=true

POSTGRES_USER=conmon
POSTGRES_PASSWORD=<strong password>
POSTGRES_DB=conmon_db

# PowerSync (self-hosted in the same Compose stack)
# Do not set VITE_POWERSYNC_URL on the Docker image build — the PWA uses the token endpoint from the API.
# POWERSYNC_URL is the public HTTPS host (443 via Traefik). Container listen port is 8080.
# PS_SOURCE_URI = same DB as DATABASE_URL (conmon_db, same POSTGRES_* password), usually without ?schema=public.
# Do not copy localhost:5434 into PS_*. PS_STORAGE_URI = database powersync, same user/password — not a second password.
# Prefer omitting PS_SOURCE_URI / PS_STORAGE_URI so Compose builds them from POSTGRES_*. URL-encode special chars in the password.
# PS_JWKS_URI is fetched by the PowerSync container: http://app:3000/api/powersync/keys (not the public tracker URL).
POWERSYNC_URL=https://sync.mydomain.com
POWERSYNC_JWT_ISS=https://app.mydomain.com
POWERSYNC_JWT_AUD=powersync
POWERSYNC_JWT_PRIVATE_KEY_B64=<single-line base64 of RSA PKCS8 PEM>
PS_SOURCE_URI=postgresql://USER:PASS@db:5432/conmon_db
PS_STORAGE_URI=postgresql://USER:PASS@db:5432/powersync
PS_JWKS_URI=http://app:3000/api/powersync/keys
PS_AUTH_AUD=powersync
```

PowerSync concepts, env-var meanings, PKCS8 openssl (Git Bash / PowerShell / cmd), `powersync-db-init`, and verify steps: [powersync-configuration.md](../deployment/powersync-configuration.md). PEM generation: [§ Generate a PKCS8 PEM](../deployment/powersync-configuration.md#generate-a-pkcs8-pem). Why one-line base64: [§ Why the PEM is stored as one-line base64](../deployment/powersync-configuration.md#why-the-pem-is-stored-as-one-line-base64).

Do **not** set `SEED_*` in production CI — seed manually on first deploy if needed.

## Seeding on Dokploy

Open Docker Terminal → `/bin/sh` → app container:

```bash
cd /app
bun run seed              # Admin + org + AI defaults (idempotent)
bun run seed:mining-demo  # Full 4-site demo with photos (default)
bun run seed:mining-demo --sync-passwords --vectorize  # Optional flags (chain any)
bun run seed:mining-demo:full  # sync passwords + vectorize (needs OPENAI_API_KEY)
bun run seed:mining-demo:clean  # Remove demo sites, users, seed media
bun run seed:mining-demo:revectorize  # Clear org embeddings + re-batch (no data re-seed)
bun run seed:demo         # Legacy slim demo + sync passwords from SEED_*
bun run seed:sync-passwords # Update passwords only (after SEED_* env change)
bun run seed:strip-demo   # Remove legacy Manager + Artisan; keep Admin
bun run seed:admin-only   # Alias for seed:strip-demo
```

### Demo lifecycle (production)

| Step                                   | Command                                             | Notes                                                |
| -------------------------------------- | --------------------------------------------------- | ---------------------------------------------------- |
| **First-time** stakeholder demo        | `bun run seed:mining-demo:full`                     | Photos + vectorize; needs `OPENAI_API_KEY`           |
| **Update** after deploy (avatars / AI) | `seed:mining-demo` → `seed:mining-demo:revectorize` | Does not reset passwords; refreshes all embeddings   |
| Reset demo data (destructive)          | `bun run seed:mining-demo:clean`                    | Removes 4 sites + demo personnel                     |
| Legacy slim demo                       | `bun run seed:demo`                                 | Old 3-user seed only                                 |
| Password env changed                   | `bun run seed:sync-passwords`                       | Does not create users                                |
| After demo                             | `bun run seed:strip-demo`                           | Remove Manager/Artisan; clear demo `SEED_*` from env |

**Full command matrix and `revectorize` behavior:** [mining-demo-seed.md § Production rollout guide](./mining-demo-seed.md#production-rollout-guide)

Each role lands on a role-specific home after login, inside the sidebar-07 app shell.

See [docs/deployment/dokploy-seeding-and-shell.md](../deployment/dokploy-seeding-and-shell.md).

## Mailbox setup

Create **`noreply@mydomain.com`** on `mail.mydomain.com`:

- SMTP: port **465** (SSL)
- Used for invitations, inspection alerts, breakdown alerts

IMAP port 993 is for mail clients only — the app uses SMTP outbound.

## Related

- [system-architecture.md](./system-architecture.md)
- [project-implementation-plan.md](./project-implementation-plan.md)
- [dokploy-production-setup.md](../deployment/dokploy-production-setup.md) — first production deploy checklist
- [powersync-configuration.md](../deployment/powersync-configuration.md) — PowerSync env, JWT PEM, init job
