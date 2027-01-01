# ConMon local Docker Compose

Infrastructure for local development: Postgres (pgvector), Mailpit, MinIO, and PowerSync. Optional **LocalStack** (emulated AWS) when `LOCALSTACK_ENABLED=true`. Apps run on the host via `bun dev`.

## Quick start

```bash
bun run docker:infra:up   # pull images, wait for db/mailpit/minio, then PowerSync + bucket init
bun run docker:infra:down # stop and remove containers
```

Equivalent raw command:

```bash
docker compose -p asset-conmon-tracker --env-file .env \
  -f compose/docker-compose.yml -f compose/docker-compose.local.yml up -d
```

## First-time setup

1. Copy root `.env.example` to `.env` if you have not already.
2. Generate a local JWT PEM and paste the one-line base64 into `POWERSYNC_JWT_PRIVATE_KEY_B64` — [PowerSync guide § Generate](../docs/deployment/powersync-configuration.md#generate-a-pkcs8-pem). Why one-line base64: [§ Why one-line](../docs/deployment/powersync-configuration.md#why-the-pem-is-stored-as-one-line-base64).

## File map

| File                             | Role                                                                                                                          |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `docker-compose.yml`             | Base stack — app, Postgres, PowerSync (`powersync` + `powersync-db-init`)                                                     |
| `docker-compose.local.yml`       | Local overlay — **published host ports** (Postgres `5434:5432`, Mailpit, MinIO, PowerSync `8080`, optional LocalStack `4566`) |
| `docker-compose.prod.yml`        | Production overlay (Dokploy) — default `image: ghcr.io/YOUR_GITHUB_ORG/YOUR_REPO` (set `APP_IMAGE_TAG` / publish your own image); Traefik for app + PowerSync; **Sablier on `app`** (15m). Pull deploy: [ghcr-dokploy-deploy.md](../docs/deployment/ghcr-dokploy-deploy.md) |
| `docker-compose.development.yml` | Development overlay (Dokploy) — same; Sablier group `asset-conmon-development`                                                |
| `.env.example`                   | Compose env vars — copy to `compose/.env` or use root `.env`                                                                  |

## Default host ports

| Service             | Host     | Container | Notes                                                                                                                                                                                  |
| ------------------- | -------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Postgres (`db`)     | **5434** | 5432      | Avoids conflict with local PostgreSQL on 5432                                                                                                                                          |
| Mailpit SMTP        | 1025     | 1025      |                                                                                                                                                                                        |
| Mailpit UI          | 8025     | 8025      | http://localhost:8025                                                                                                                                                                  |
| MinIO API           | 9000     | 9000      |                                                                                                                                                                                        |
| MinIO console       | 9001     | 9001      | http://localhost:9001                                                                                                                                                                  |
| PowerSync           | **8080** | 8080      | Local sync service (`POWERSYNC_URL`). Hosted: Traefik HTTPS **443** → this container port; see [powersync-configuration.md](../docs/deployment/powersync-configuration.md#dokploy-domains-and-ports) |
| App (optional)      | 3000     | 3000      | Full-stack Docker verify only — do not run with `bun dev`                                                                                                                              |
| LocalStack (opt-in) | **4566** | 4566      | Gateway; Compose profile `localstack` when `LOCALSTACK_ENABLED=true` — [localstack-and-aws-local-cdk.md](../docs/deployment/localstack-and-aws-local-cdk.md)                                              |

Root `.env.example` mirrors these host ports (`DATABASE_URL` → `localhost:5434`).

## LocalStack (optional)

Default off. Inspection photos stay on **MinIO**, not LocalStack S3.

1. Set `LOCALSTACK_ENABLED=true` in root `.env` (see `.env.example`).
2. `bun run docker:infra:up` — pulls/starts `localstack` with the other core services.
3. `bun run aws:local:deploy` — CDK stack in `infra/aws-local/` (SNS → SQS).
4. `bun run docker:infra:verify` includes LocalStack health when enabled.

`docker:infra:down` passes the `localstack` Compose profile when enabled so the emulator container is removed with the stack.

Lambda emulation needs `/var/run/docker.sock` in the LocalStack service; trim `lambda` from `LOCALSTACK_SERVICES` if you only need SNS/SQS.

## Port conflict resolution

1. Run `bun run docker:infra:up` (or `docker compose … up`) and note the failing service and port.
2. Edit the **host** side in `docker-compose.local.yml` (e.g. `5434:5432` → `5435:5432`).
3. Update root `.env.example` and your local `.env` to match the new host port.
4. Re-run `bun run docker:infra:up`.

Repeat until all services bind successfully.

### MinIO images (`pull access denied for minio/minio`)

Official `minio/minio` and `minio/mc` were removed from Docker Hub (Quay copies require login). Local overlay defaults to **pgsty/silo** and **pgsty/mc** — S3-compatible, same `MINIO_*` credentials, health URL `/minio/health/live`, and existing `minio_data` volumes.

Override pinned images in root `.env` (see `.env.example`):

- `MINIO_SERVER_IMAGE`
- `MINIO_MC_IMAGE`

`bun run docker:infra:up` pulls `db`, `mailpit`, and `minio` before `up` so a MinIO pull failure does not leave Postgres half-pulled.

### PowerSync exit 150 (`postgres query failed`)

Usually the **storage** database (`powersync`) was not created before the sync service started.

1. Always use `bun run docker:infra:up` (not bare `docker compose up` without `--env-file .env`).
2. Ensure root `.env` includes `PS_JWKS_URI` and `PS_AUTH_AUD` — **do not leave them blank** (empty values override Compose defaults).
3. Repair without wiping Postgres data:

```bash
bun run docker:infra:up:repair-powersync
```

4. Confirm logs show `Service started` and `Running on port 8080`:

```bash
docker compose -p asset-conmon-tracker --env-file .env -f compose/docker-compose.yml -f compose/docker-compose.local.yml logs powersync --tail 20
```

See [docs/deployment/powersync-configuration.md](../docs/deployment/powersync-configuration.md). Full troubleshooting: [powersync-troubleshooting.md](../docs/deployment/powersync-troubleshooting.md).

### S2302 / No sync config available (client download error)

Full guide: [powersync-troubleshooting.md](../docs/deployment/powersync-troubleshooting.md#s2302--no-sync-config-available).

Symptom: sync badge stuck on **Sync Pending** or **Sync Unavailable**; Admin diagnostics show `[PSYNC_S2302] No sync config available`.

`docker:infra:up` starts PowerSync **before** Prisma migrations create the tables referenced in [`powersync/sync-rules.yaml`](../powersync/sync-rules.yaml). After your first migrate (or any migration that adds synced tables), recreate the sync service **while infra stays up** — you do **not** need `docker:infra:down`:

```bash
bun run db:migrate
bun run docker:infra:up:post-migrate
```

Wait ~30–60s, then confirm logs include **`Loaded sync config`** and **`Service started`**:

```bash
docker compose -p asset-conmon-tracker --env-file .env -f compose/docker-compose.yml -f compose/docker-compose.local.yml logs powersync --tail 30
```

Also ensure `bun dev` is running so PowerSync can reach JWKS at `http://host.docker.internal:3000/api/powersync/keys`.

### PSYNC_S1120 / all replication slots are in use

Full guide: [powersync-troubleshooting.md](../docs/deployment/powersync-troubleshooting.md#s1120--replication-slots-exhausted).

Repeated `docker compose … up --force-recreate powersync` without cleanup can leave **inactive** `powersync_*` replication slots in Postgres. When the slot limit is reached, replication fails and downloads stall (client may show S2302).

List slots:

```bash
docker compose -p asset-conmon-tracker --env-file .env -f compose/docker-compose.yml -f compose/docker-compose.local.yml exec -T db psql -U conmon -d conmon_db -c "SELECT slot_name, active FROM pg_replication_slots WHERE slot_name LIKE 'powersync_%';"
```

Drop **inactive** slots only, then repair:

```bash
docker compose -p asset-conmon-tracker --env-file .env -f compose/docker-compose.yml -f compose/docker-compose.local.yml exec -T db psql -U conmon -d conmon_db -c "SELECT pg_drop_replication_slot(slot_name) FROM pg_replication_slots WHERE slot_name LIKE 'powersync_%' AND NOT active;"
bun run docker:infra:up:repair-powersync
```

### Host vs container ports

- **Container port** stays at the service default (Postgres `5432`, MinIO `9000`, etc.).
- **Host port** is what `localhost` tools use — Prisma CLI, API, Vite dev server.
- **Inside Compose**, apps connect via service names: `postgresql://…@db:5432/…`, `http://minio:9000`.

Do **not** change `@db:5432` in `docker-compose.yml` service env — only change host URLs in `.env`.

## Multi-project context

Running several repos or a system PostgreSQL on the same machine? Increment **host** ports in `docker-compose.local.yml` and match root `.env` — [local-docker-port-conflicts.md](../docs/deployment/local-docker-port-conflicts.md).

### Prisma migrate: `type "vector" does not exist` (P3006)

Migrations run `CREATE EXTENSION vector` before the first `vector` column so Prisma’s **shadow database** works without Docker `init.sql`. If Prisma says a migration **was modified after it was applied**, reset local dev data once (Docker volume keeps Postgres files; reset only drops the `conmon_db` schema):

```bash
bun run db:reset
bun run db:migrate
```

## Typical dev loop

```bash
bun run docker:infra:up
bun run db:migrate
bun run docker:infra:post-migrate
bun run seed
bun run seed:mining-demo:full   # 4-site demo + photos + vectorize (needs OPENAI_API_KEY)
bun dev
```
