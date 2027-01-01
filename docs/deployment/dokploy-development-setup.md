# Dokploy development setup (ConMon)

Operational checklist for first deploy to `https://staging-app.mydomain.com`. Mirrors production setup with development hostnames and compose overlay.

Production counterpart: [dokploy-production-setup.md](./dokploy-production-setup.md).

## 1. Create Dokploy application

1. Dokploy → **Create application** → name: `your-app-development`
2. Source: GitHub repo `asset-conmon-tracker` (or your fork)
3. Branch: **`development`**
4. Build type: **Docker Compose**
5. Compose files (relative to repo root):
   - `compose/docker-compose.yml`
   - `compose/docker-compose.development.yml`

## 2. Network

Confirm external network `dokploy-network` exists on the VPS (Traefik). The development overlay attaches app, Postgres, PowerSync init, and PowerSync to this network.

## 3. Environment variables

Set in Dokploy (never commit secrets). Use **development** hostnames:

| Variable | Value |
|----------|-------|
| `NODE_ENV` | `production` |
| `PORT` | `3000` |
| `POSTGRES_USER` | strong username |
| `POSTGRES_PASSWORD` | strong password |
| `POSTGRES_DB` | `conmon_db` |
| `BETTER_AUTH_SECRET` | `openssl rand -hex 32` (**separate from production**) |
| `BETTER_AUTH_URL` | `https://staging-app.mydomain.com` |
| `CLIENT_ORIGIN` | `https://staging-app.mydomain.com` |
| `SMTP_*` / `EMAIL_FROM` | Same mail host as prod or dev mailbox |
| `MINIO_*` | Shared MinIO instance (scoped keys recommended) |
| `POWERSYNC_URL` | `https://sync.staging-app.mydomain.com` |
| `POWERSYNC_JWT_ISS` | `https://staging-app.mydomain.com` |
| `POWERSYNC_JWT_AUD` | `powersync` |
| `POWERSYNC_JWT_PRIVATE_KEY_B64` | **New** RSA PKCS8 PEM (base64) — not the production key |
| `PS_JWKS_URI` | `http://app:3000/api/powersync/keys` |
| `PS_AUTH_AUD` | `powersync` |

Generate JWT PEM: [powersync-configuration.md](./powersync-configuration.md).

Do **not** set routine `SEED_*` on deploy. Use `seed:admin-only` once via terminal if needed.

## 4. Add Domains

| Host | Service | Container port |
|------|---------|----------------|
| `staging-app.mydomain.com` | `app` | **3000** |
| `sync.staging-app.mydomain.com` | `powersync` | **8080** |

DNS A records for both hosts must point at the VPS IP. See [product/deployment.md](../product/deployment.md).

## 5. GitHub webhook

1. GitHub → repo → **Settings** → **Environments** → `development`
2. Add secret `DOKPLOY_WEBHOOK_URL` from Dokploy app webhook
3. Pushes to **`development`** trigger [deploy-development.yml](../../.github/workflows/deploy-development.yml) after CI passes

## 6. Development smoke test

After first deploy:

- [ ] `GET https://staging-app.mydomain.com/api/health` → `status: ok`
- [ ] Login as seeded admin (or post `seed:admin-only`)
- [ ] Manager dashboard loads heat map sections
- [ ] PowerSync connects (Artisan assignments / offline sync page)
- [ ] CI E2E suite green on PR to `development`

## 7. Branch model

ConMon uses **two branches only**:

- `development` → this app (pre-production)
- `main` → `your-app-production`

There is **no `staging` branch** in this project.

## Related

- [on-call-runbook.md](./on-call-runbook.md)
- [product/deployment.md](../product/deployment.md)
