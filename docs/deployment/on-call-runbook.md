# On-call runbook (ConMon)

Operational guide for `your-app-production` and `your-app-development` on Dokploy.

## Environments

| Branch | Dokploy app         | App URL                                | Sync URL                                |
| ------ | ------------------- | -------------------------------------- | --------------------------------------- |
| `main` | `your-app-production` | `https://app.mydomain.com` | `https://sync.mydomain.com` |
| `main` | `your-marketing-app`  | `https://mydomain.com`     | —                                       |

Full deploy reference: [product/deployment.md](../product/deployment.md).

## Health checks

1. **API liveness**

   ```bash
   curl -sS https://app.mydomain.com/api/health
   ```

   Expected: `{"status":"ok","service":"conmon-api"}` (may include `"storageWarning":true` when MinIO usage crosses `MINIO_STORAGE_WARNING_THRESHOLD`)

2. **Dokploy containers** — app, `db`, `powersync` running; no restart loop.

3. **PowerSync** — browser devtools → Network → PowerSync WebSocket connects to sync host after login.

4. **Login smoke** — Admin login at `/login` → `/admin/overview`.

## Logs

| Component      | Where                              |
| -------------- | ---------------------------------- |
| Express API    | Dokploy → app service → **Logs**   |
| Postgres       | Dokploy → `db` service logs        |
| PowerSync      | Dokploy → `powersync` service logs |
| Deploy / build | Dokploy deployment history         |

Local reproduction: `bun dev` + `bun run docker:infra:up` (Postgres `:5434`, PowerSync `:8080`, MinIO `:9000`).

## Database and seeding on VPS

Use Dokploy **Terminal** on the `app` container. See [dokploy-seeding-and-shell.md](./dokploy-seeding-and-shell.md).

**First deploy / lost admin:**

```bash
bun run seed:admin-only
```

**Never** set `SEED_*` on routine production deploys.

**Migrations** (if entrypoint did not run):

```bash
cd /app/packages/database && bunx prisma migrate deploy
```

**Mining demo seed / revectorize** (avatars, AI knowledge, embeddings): see [mining-demo-seed.md § Production rollout guide](../product/mining-demo-seed.md#production-rollout-guide). Typical update on existing prod:

```bash
cd /app
bun run seed:mining-demo
bun run seed:mining-demo:revectorize
```

Requires non-empty `OPENAI_API_KEY` in the app container for `revectorize`.

## Rollback

1. Dokploy → application → **Deployments** → redeploy previous successful build.
2. Or revert commit on `main` / `development` and push (CI → deploy webhook).

Do not force-push `main` without team agreement.

## Common incidents

| Symptom                                            | Likely cause                                              | Action                                                                                                                                                                                                                                                                                                                                   |
| -------------------------------------------------- | --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 502 on app URL                                     | App container down / Traefik                              | Check Dokploy logs; redeploy                                                                                                                                                                                                                                                                                                             |
| Login works, sync fails                            | PowerSync, JWT mismatch, migrations, or replication slots | [powersync-troubleshooting.md](./powersync-troubleshooting.md); JWT auth failures → [powersync-configuration.md § Troubleshooting](./powersync-configuration.md#troubleshooting). Verify `POWERSYNC_*`, `PS_JWKS_URI`, stable `POWERSYNC_JWT_PRIVATE_KEY_B64`. On VPS run `prisma migrate deploy` before expecting sync downloads. |
| Photos fail upload                                 | MinIO credentials / bucket                                | Check `MINIO_*` env; bucket exists                                                                                                                                                                                                                                                                                                       |
| AI query errors                                    | `OPENAI_API_KEY` or `aiEnabled` off                       | Admin → AI settings; check API logs                                                                                                                                                                                                                                                                                                      |
| `storageWarning: true` on `/api/health`            | MinIO bucket nearing quota                                | Admin → System settings → `storage`; raise quota or prune old objects — see `MINIO_STORAGE_*` env                                                                                                                                                                                                                                        |
| E2E / test DB confusion                            | Wrong `DATABASE_URL`                                      | Production uses `conmon_db`; never `conmon_test` on VPS                                                                                                                                                                                                                                                                                  |
| Deploy **Cancelled**, VPS unreachable during build | OOM on small VPS                                          | See [troubleshooting-vps-builds.md](./troubleshooting-vps-builds.md)                                                                                                                                                                                                                                                                     |

## Escalation

| Role                       | Contact     |
| -------------------------- | ----------- |
| Primary on-call            | _(fill in)_ |
| Secondary                  | _(fill in)_ |
| Infrastructure (VPS / DNS) | _(fill in)_ |

## Related

- [powersync-troubleshooting.md](./powersync-troubleshooting.md)
- [dokploy-production-setup.md](./dokploy-production-setup.md)
- [troubleshooting-vps-builds.md](./troubleshooting-vps-builds.md)
- [dokploy-development-setup.md](./dokploy-development-setup.md)
- [production-checklist.md](../security/production-checklist.md)
- [e2e-test-database.md](../testing/e2e-test-database.md) — CI uses `conmon_test` only
