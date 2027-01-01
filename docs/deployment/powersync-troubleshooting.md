# PowerSync troubleshooting (ConMon)

Operational guide for local Docker dev and hosted Dokploy sync failures. Configuration and JWT setup: [powersync-configuration.md](./powersync-configuration.md). Quick command snippets: [compose/README.md](../../compose/README.md).

Do **not** paste real PEM or base64 into this file or git.

---

## Read this first (client vs server)

PowerSync in ConMon has two independent paths:

| Path         | Direction                | Component                                                    |
| ------------ | ------------------------ | ------------------------------------------------------------ |
| **Download** | Postgres → device SQLite | PowerSync service (`:8080` local, `sync.tracker…` hosted)    |
| **Upload**   | Device SQLite → Postgres | Express `POST /api/powersync/upload` (session cookie + RBAC) |

Most “sync broken” reports are **download** failures on the server, not upload queue bugs.

**Client signals that look scary but are often side effects:**

- **`[PSYNC_S2302] No sync config available`** in Admin diagnostics — the sync **service** has no active download config. Fix the server stack, not the PWA upload handler.
- **Queue size 0 / empty `ps_crud`** — expected when download never succeeded; there is nothing to upload yet.
- **Brief “Connecting…”** — normal during WebSocket handshake or reconnect grace (`RECONNECT_GRACE_MS` in [`apps/web/src/hooks/use-sync-status.ts`](../../apps/web/src/hooks/use-sync-status.ts)).

Admin diagnostics on `/artisan/sync` surface SDK `dataFlowStatus.downloadError` / `uploadError` via `useSyncStatus()`.

```mermaid
flowchart TD
  subgraph client [Client symptoms]
    Badge["Badge: Sync Unavailable"]
    Diag["Download Error PSYNC_S2302"]
    Queue["Queue size 0"]
  end
  subgraph server [Server causes]
    NoConfig["No active sync config"]
    Slots["Replication slots exhausted PSYNC_S1120"]
    Bootstrap["PowerSync started before migrate"]
    JWKS["JWKS unreachable or bad JWT"]
  end
  Diag --> NoConfig
  NoConfig --> Bootstrap
  NoConfig --> Slots
  NoConfig --> JWKS
  Queue --> NoConfig
  Badge --> NoConfig
```

---

## Local bootstrap order

Verified sequence for a fresh machine or after pulling migrations:

```bash
bun run docker:infra:up
cd packages/database && bunx prisma migrate dev
bun run docker:infra:post-migrate
bun run seed
bun dev
```

`docker:infra:up` starts PowerSync **before** Prisma creates the tables referenced in [`powersync/sync-rules.yaml`](../../powersync/sync-rules.yaml). **Always run `docker:infra:post-migrate` after migrate** on first setup or when sync rules gain new tables.

### FAQ — do I need `docker:infra:down` before post-migrate?

**No.** Run `bun run docker:infra:post-migrate` **while** infra is already up.

- It is an alias for `docker:infra:repair-powersync` ([`package.json`](../../package.json)).
- It re-runs the one-shot `powersync-db-init` job and **force-recreates** only the `powersync` container.
- Postgres, Mailpit, and MinIO keep running.

Use `bun run docker:infra:down` only when you want to stop the entire stack (end of day, port conflicts, full reset).

Wait ~30–60s after post-migrate before checking the app.

---

## Diagnostic checklist (local)

Run from repo root. Compose project flags (copy as one line or use scripts):

```bash
docker compose -p asset-conmon-tracker --env-file .env \
  -f compose/docker-compose.yml -f compose/docker-compose.local.yml
```

| Step | Check                     | Healthy signal                                                                                                                                                                  |
| ---- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | PowerSync logs            | `Service started`, `Loaded sync config`, `checkpoint_complete`                                                                                                                  |
| 2    | JWKS (requires `bun dev`) | `curl -s http://localhost:3000/api/powersync/keys` → JSON with `keys` array                                                                                                     |
| 3    | `.env` non-empty          | `PS_JWKS_URI`, `PS_AUTH_AUD`, `POWERSYNC_JWT_ISS`, `POWERSYNC_JWT_AUD`, `VITE_POWERSYNC_URL`, stable `POWERSYNC_JWT_PRIVATE_KEY_B64` — see [`.env.example`](../../.env.example) |
| 4    | Replication slots         | One or two **active** `powersync_*` slots — not ~10 inactive orphans                                                                                                            |
| 5    | Browser                   | Sign in → `/artisan/sync` → badge **Online & Synced**; download error cleared                                                                                                   |

**Logs:**

```bash
docker compose -p asset-conmon-tracker --env-file .env \
  -f compose/docker-compose.yml -f compose/docker-compose.local.yml \
  logs powersync --tail 100
```

**Replication slots:**

```bash
docker compose -p asset-conmon-tracker --env-file .env \
  -f compose/docker-compose.yml -f compose/docker-compose.local.yml \
  exec -T db psql -U conmon -d conmon_db \
  -c "SELECT slot_name, active FROM pg_replication_slots WHERE slot_name LIKE 'powersync_%';"
```

---

## Symptom → cause → fix

| Symptom / code                                     | Likely cause                                                           | Fix                                                                                                         |
| -------------------------------------------------- | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `PSYNC_S2302` download error                       | Sync config not active (bootstrap order or broken replication)         | `prisma migrate dev` then `bun run docker:infra:post-migrate`; check logs                                   |
| `PSYNC_S1120` + “all replication slots are in use” | Stale inactive `powersync_*` slots after repeated PowerSync recreates  | Drop **inactive** slots (below); `bun run docker:infra:repair-powersync`                                    |
| PowerSync exit 150                                 | Storage DB `powersync` missing, or blank `PS_JWKS_URI` / `PS_AUTH_AUD` | `bun run docker:infra:repair-powersync`; fix `.env` (empty keys override Compose defaults)                  |
| Badge **Connecting…** (brief)                      | WebSocket handshake / reconnect grace                                  | Wait a few seconds; refresh if stuck >30s                                                                   |
| Auth / token errors (not S2302)                    | `bun dev` not running, or new RSA key every API restart                | Start API; set stable `POWERSYNC_JWT_PRIVATE_KEY_B64` — [powersync-configuration.md](./powersync-configuration.md)        |
| Badge **Sync Unavailable**                         | Browser offline, or server download path broken                        | Check `navigator.onLine`; then server checklist above                                                       |
| Login works, sync fails (hosted)                   | JWT mismatch, migrations not applied, or PowerSync container unhealthy | Dokploy logs; verify env + `prisma migrate deploy` before sync — [on-call-runbook.md](./on-call-runbook.md) |

---

## Issue deep-dives

### S2302 — No sync config available

**What it means:** The PowerSync service cannot serve an active sync rules config for downloads. The client shows this as a **download** error in Admin diagnostics.

**Common local causes:**

1. **Bootstrap order** — PowerSync started before migrations created synced tables. Fix: migrate, then `bun run docker:infra:post-migrate`.
2. **Replication never started** — often `PSYNC_S1120` in server logs (see below), which leaves sync config inactive from the client’s perspective.

**Hosted:** Apply `prisma migrate deploy` on the app container **before** expecting the `powersync` service to serve downloads. Redeploy PowerSync after migration if sync rules changed.

### S1120 — Replication slots exhausted

**What it means:** Postgres refused `CREATE_REPLICATION_SLOT` because `max_replication_slots` is full (often 10 on default Postgres).

**Why it happens locally:** Each `docker compose … up --force-recreate powersync` can leave an **inactive** `powersync_*` slot. After many restarts, new replication cannot start. Server logs show:

```text
[PSYNC_S1120] Postgres error while replicating
cause all replication slots are in use
```

The client may still show **S2302** because download config never activates.

**Fix:**

1. List slots (diagnostic checklist above).
2. Drop **inactive** slots only — never drop a slot where `active = t`:

```bash
docker compose -p asset-conmon-tracker --env-file .env \
  -f compose/docker-compose.yml -f compose/docker-compose.local.yml \
  exec -T db psql -U conmon -d conmon_db \
  -c "SELECT pg_drop_replication_slot(slot_name) FROM pg_replication_slots WHERE slot_name LIKE 'powersync_%' AND NOT active;"
```

3. Recreate PowerSync:

```bash
bun run docker:infra:repair-powersync
```

### PowerSync exit 150

Usually the **storage** database (`powersync`) was not initialized, or `.env` has **blank** `PS_JWKS_URI` / `PS_AUTH_AUD` (empty values skip Compose defaults and break startup).

Always use `bun run docker:infra:up` or `docker:infra:repair-powersync` with `--env-file .env`.

### JWKS and JWT (local)

- PowerSync fetches JWKS from `http://host.docker.internal:3000/api/powersync/keys` while **`bun dev`** runs on the host ([`compose/docker-compose.local.yml`](../../compose/docker-compose.local.yml)).
- If the API restarts with an empty `POWERSYNC_JWT_PRIVATE_KEY_B64`, a new key is generated each time — tokens become invalid until clients reconnect. Generate and persist a stable key per [powersync-configuration.md](./powersync-configuration.md).

---

## Sync badge labels (web)

Labels are computed in [`use-sync-status.ts`](../../apps/web/src/hooks/use-sync-status.ts). UX reference: [manual §11](../manual/11-loading-and-feedback-states.md).

| Label                                 | Typical meaning                                           |
| ------------------------------------- | --------------------------------------------------------- |
| **Connecting…**                       | Handshake or reconnect grace; not an error by itself      |
| **Sync Pending**                      | Connected but initial download not complete (`hasSynced`) |
| **Syncing** / **Syncing (N Pending)** | Active transfer or local upload queue                     |
| **Sync Unavailable**                  | Browser online but PowerSync download path failed         |
| **Offline** / **Offline (N Queued)**  | Browser reports offline                                   |
| **Online & Synced**                   | Download healthy; no pending work                         |

Healthy steady state after login: **Online & Synced**.

---

## `POST /api/powersync/upload` returns 429

Symptoms: draft stuck on **Syncing draft to server…**, Network tab shows **`ratelimit-remaining: 0`**.

| Cause                                                  | Fix                                                                                                                    |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| Local dev exceeded **120 uploads / 15m** (old default) | Add to root `.env`: `RATE_LIMIT_DISABLED=true` **or** `RATE_LIMIT_POWERSYNC_UPLOAD_MAX=2000` — restart `bun dev` (API) |
| Client retry storm                                     | PWA now honors `Retry-After` and pauses background drains; hard refresh after the window resets                        |

Non-production API default is **1200 uploads / 15m** unless `RATE_LIMIT_POWERSYNC_UPLOAD_MAX` is set. Production stays at 120. See [`.env.example`](../../.env.example).

---

## Success criteria

- PowerSync logs: `Service started`, `Loaded sync config`, replication without repeating fatal errors
- `curl http://localhost:3000/api/powersync/keys` returns keys while `bun dev` runs
- `/artisan/sync`: no S2302 download error; badge **Online & Synced**
- Replication slots: at most one or two active `powersync_*` slots under normal dev

---

## Related

- [powersync-configuration.md](./powersync-configuration.md) — architecture, env vars, JWT generation
- [compose/README.md](../../compose/README.md) — Docker quick commands
- [on-call-runbook.md](./on-call-runbook.md) — hosted incidents
- [powersync/config.yaml](../../powersync/config.yaml) / [powersync/sync-rules.yaml](../../powersync/sync-rules.yaml)
- [`apps/web/src/hooks/use-sync-status.ts`](../../apps/web/src/hooks/use-sync-status.ts) — badge and diagnostics wiring
