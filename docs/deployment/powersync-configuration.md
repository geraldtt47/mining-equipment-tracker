# PowerSync configuration (ConMon)

How self-hosted PowerSync is wired for ConMon: artisan offline capture, JWT keys, environment variables, and openssl in Git Bash, PowerShell, and cmd.

Product deploy checklist (DNS, Dokploy compose): [docs/product/deployment.md](../product/deployment.md). First production app: [dokploy-production-setup.md](./dokploy-production-setup.md).

Do **not** paste real PEM or base64 into this file or git.

---

## How PowerSync fits the application

ConMon artisans inspect flotation cells in the plant, often with **poor or no Wi‑Fi**. The Vite PWA (`apps/web`) keeps inspection rows in an on-device **SQLite** database via `@powersync/web`. Hierarchy (sites, sections, cells) still loads over **HTTP** from Express. Inspection **photos** go to **MinIO**, not PowerSync.

When online, PowerSync **replicates** allowed Postgres rows down to SQLite (sync rules). When the artisan saves a draft, SQLite is updated immediately; a background **upload** sends CRUD to Express (`POST /api/powersync/upload`), which applies Prisma + RBAC. The browser never talks to Postgres.

```mermaid
flowchart LR
  Artisan[Artisan_PWA]
  SQLite[PowerSync_SQLite]
  App[Express_app_3000]
  PS[PowerSync_8080]
  PG[(Postgres)]
  MinIO[MinIO]
  Artisan --> SQLite
  Artisan -->|"GET /api/powersync/token cookies"| App
  Artisan -->|"stream JWT"| PS
  Artisan -->|"POST /api/powersync/upload cookies"| App
  Artisan -->|"presign photos"| App
  App --> MinIO
  PS -->|"JWKS /api/powersync/keys"| App
  PS -->|"logical replication"| PG
  App --> PG
```

| Piece                        | Role                                                                                                                                                    |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/powersync/token`   | Session cookie → RSA-signed JWT + `endpoint` (`POWERSYNC_URL`)                                                                                          |
| `GET /api/powersync/keys`    | JWKS (public keys only). PowerSync fetches this on the **Docker network**                                                                               |
| `POST /api/powersync/upload` | Applies client CRUD; not the PowerSync HTTP API                                                                                                         |
| `powersync` container        | Sync service (`journeyapps/powersync-service@sha256:0fc9f65e…`), port 8080 — pinned in [`compose/docker-compose.yml`](../../compose/docker-compose.yml) |
| `powersync-db-init`          | One-shot: create DB `powersync` + publication `powersync`, then **exit**                                                                                |
| `powersync/sync-rules.yaml`  | What SQLite may download. Queries must be **one table** (no JOIN / `IN (SELECT …)`)                                                                     |
| `embedding` columns          | Server-only pgvector; **never** in sync rules                                                                                                           |

Local bootstrap order:

```bash
bun run docker:infra:up
cd packages/database && bunx prisma migrate dev
bun run docker:infra:post-migrate   # alias for repair-powersync — run after schema exists
bun run seed
bun dev
```

`docker:infra:up` starts PowerSync before migrations; sync rules reference Prisma tables that may not exist yet. **Always run `docker:infra:post-migrate` after migrate** on a fresh machine or after adding synced tables. Replication and bootstrap issues: [powersync-troubleshooting.md](./powersync-troubleshooting.md).

Hosted: Traefik `https://sync.mydomain.com` (prod). Optional legacy dev stack used `sync.staging-app.mydomain.com`. Apply migrations before expecting the sync service to serve downloads.

---

## Why PowerSync needs a separate JWT key

Better Auth issues **session cookies** that Express validates on every REST call. PowerSync is a **separate service** on port 8080 — it does not share Express middleware or cookie parsing. The PWA must prove identity to PowerSync with something PowerSync can verify independently.

That proof is a **signed JWT**: Express mints it after confirming the session cookie; the PWA presents it when opening the sync stream. PowerSync checks the signature against **public keys** (JWKS) fetched from Express — it never sees the private key or the PEM file.

**Simple analogy:** The session cookie is your staff ID checked at the office reception (Express). PowerSync is the warehouse gate across the street — it needs its own **wristband** (JWT) stamped by reception, not your internal ID card.

The private RSA key lives only on Express (`POWERSYNC_JWT_PRIVATE_KEY_B64`). PowerSync reads `PS_JWKS_URI` to obtain the matching public key. See [Auth flow](#auth-flow) and [What the PEM file is and what consumes it](#what-the-pem-file-is-and-what-consumes-it).

```mermaid
flowchart TB
  subgraph pwa [PWA]
    User[Logged_in_artisan]
  end
  subgraph express_lane [Express_port_3000]
    Cookie[Session_cookie]
    REST["REST: upload, presign, hierarchy"]
    TokenMint["GET /api/powersync/token"]
  end
  subgraph ps_lane [PowerSync_port_8080]
    JWT[JWT_signed_ticket]
    Stream[Sync_download_stream]
  end
  User --> Cookie --> REST
  User --> TokenMint
  TokenMint -->|"signs with private PEM"| JWT
  JWT --> Stream
  Cookie -.->|"not accepted"| Stream
```

Cookies and JWTs are **parallel auth paths** — uploads still use cookies; sync downloads use JWT only.

---

## JWT key concepts

| Term                    | Definition                                                                                                                         | Analogy                                                               |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| **JWT**                 | Signed ticket the PWA sends to PowerSync. `sub` = user id; custom claims include `app_role`, `organization_id`.                    | Wristband at the gate                                                 |
| **RSA**                 | Two related keys: **private signs**, **public verifies**. We use 2048-bit.                                                         | Steel stamp vs the imprint everyone can check                         |
| **RS256**               | JWT algorithm: RSA signature with SHA-256. Used in [`apps/api/src/lib/powersync-jwt.ts`](../../apps/api/src/lib/powersync-jwt.ts). | The stamping technique                                                |
| **PKCS#8**              | Standard layout of a private key. File header `-----BEGIN PRIVATE KEY-----` (not `BEGIN RSA PRIVATE KEY`). API uses `importPKCS8`. | The filing format of the stamp                                        |
| **PEM**                 | That key written as **text** (begin/end lines + body).                                                                             | The stamp drawn on a letter so it can travel as a file                |
| **Base64 (`_B64`)**     | Entire PEM file packed into **one line**. Dokploy and `.env` hate multiline secrets.                                               | Folding the letter so it fits in a single form field                  |
| **JWKS**                | JSON of **public** keys at `/api/powersync/keys`. Safe to fetch.                                                                   | Public registry of valid imprint patterns                             |
| **`iss` / `aud`**       | JWT claims: issuer (`POWERSYNC_JWT_ISS`) and audience (`powersync`, must match `PS_AUTH_AUD`).                                     | Who stamped the wristband / which gate accepts it                     |
| **`kid`**               | Key ID in the JWT header and JWKS (`conmon-powersync-dev`). Lets verifiers pick the right public key.                              | Serial number on the stamp                                            |
| **Stable key**          | Same `POWERSYNC_JWT_PRIVATE_KEY_B64` across API restarts and deploys. Required on Dokploy.                                         | One stamp kept in the safe — wristbands stay valid until expiry       |
| **Ephemeral key**       | API generates a random in-memory key when `B64` is empty. Changes every process restart.                                           | A new stamp carved each morning — yesterday's wristbands stop working |
| **Logical replication** | Postgres streams row changes to PowerSync. Needs `wal_level=logical`.                                                              | A live ticker of table updates                                        |
| **Publication**         | Named set of tables Postgres will stream (`CREATE PUBLICATION powersync`).                                                         | The list of tickers the contractor subscribed to                      |
| **Sync rules**          | YAML that defines buckets and SELECT statements. PowerSync Open Edition: **one FROM table** per query.                             | Floor rules: which clipboards each artisan may copy                   |

**Stamp vs warehouse:** MinIO stores inspection images. Never put the JWT private key in MinIO.

**Contractor:** `powersync-db-init` runs `docker/powersync-db-init.sh` (idempotent SQL in `docker/powersync-init.sql`), then **leaves**. Docker Desktop **Exited (0)** is success. Safe to delete the **stopped container**. Do not remove the Compose **service**. Needed again after empty Postgres volume / `docker compose down -v` / dropped DB or publication. On Dokploy, Postgres stays on the Compose default network. Production uses hostname `your-app-production-postgres`; development uses `your-app-development-postgres`. Do not point init at generic `db` on `dokploy-network` — that often resolves to the other environment (same username `conmon`, different password → `FATAL: password authentication failed`).

Local PEM and hosted PEM **must differ**. Generate once per environment.

```mermaid
flowchart LR
  subgraph express_only [Express_only]
    PemPrivate["Private PEM\n(importPKCS8)"]
    SignOp[SignJWT_RS256]
    PemPrivate --> SignOp
  end
  subgraph shared [Derived_public_half]
    JWKS["JWKS\nGET /api/powersync/keys"]
  end
  subgraph powersync_only [PowerSync_only]
    VerifyOp[Verify_signature_and_aud]
  end
  SignOp -->|"JWT"| VerifyOp
  PemPrivate -->|"createPublicKey"| JWKS
  JWKS -->|"PS_JWKS_URI fetch"| VerifyOp
```

---

## Auth flow

```mermaid
sequenceDiagram
  participant PWA
  participant Express
  participant PowerSync
  PWA->>Express: GET /api/powersync/token (session cookie)
  Express->>Express: Sign JWT with POWERSYNC_JWT_PRIVATE_KEY_B64
  Express-->>PWA: token + endpoint
  PWA->>PowerSync: Open sync stream with JWT
  PowerSync->>Express: GET PS_JWKS_URI (public keys)
  Express-->>PowerSync: JWKS JSON
  PowerSync->>PowerSync: Verify signature + aud
  PowerSync-->>PWA: Replicate allowed rows
```

1. Artisan is logged in (Better Auth session cookie on Express).
2. PWA calls `GET /api/powersync/token`. Express signs an RS256 JWT via [`signPowerSyncToken`](../../apps/api/src/lib/powersync-jwt.ts) using the private key from `POWERSYNC_JWT_PRIVATE_KEY_B64`.
3. PWA opens a stream to PowerSync (`POWERSYNC_URL` from the token `endpoint`) and sends that JWT.
4. PowerSync HTTP-GETs `PS_JWKS_URI` (`GET /api/powersync/keys`), verifies the signature and that `aud` matches `PS_AUTH_AUD`.
5. Sync rules in [`powersync/sync-rules.yaml`](../../powersync/sync-rules.yaml) filter rows using `request.user_id()` and JWT claims.

Upload mutations (`POST /api/powersync/upload`) still use the **session cookie** — not the JWT. The JWT authorizes the **download stream** only.

---

## What the PEM file is and what consumes it

```mermaid
flowchart TD
  Gen["openssl genpkey"] --> PemFile["secrets/*.pem\nmultiline PKCS8"]
  PemFile -->|"openssl base64 -A"| B64["POWERSYNC_JWT_PRIVATE_KEY_B64\none line in .env / Dokploy"]
  B64 -->|"Buffer.from base64 decode"| PemRuntime["PEM string in memory"]
  PemRuntime --> ImportPKCS8["importPKCS8 → private key"]
  PemRuntime --> ExportPub["createPublicKey → JWKS"]
  ImportPKCS8 --> Sign["signPowerSyncToken"]
  ExportPub --> KeysEndpoint["GET /api/powersync/keys"]
  KeysEndpoint -->|"PS_JWKS_URI"| PSVerify["PowerSync verifies JWT"]
  Sign -->|"JWT on stream"| PSVerify
  PemFile -.->|"never read by"| PSVerify
  B64 -.->|"never read by"| PSVerify
```

| Artifact                               | What it is                                              | Who reads it                          |
| -------------------------------------- | ------------------------------------------------------- | ------------------------------------- |
| `secrets/powersync-jwt-local.pem`      | PKCS#8 RSA private key on disk (`BEGIN PRIVATE KEY`)    | You (openssl); gitignored             |
| `secrets/powersync-jwt-production.pem` | Same format for Dokploy / hosted                        | Password manager backup; gitignored   |
| `POWERSYNC_JWT_PRIVATE_KEY_B64`        | Entire PEM file as one base64 line in `.env` or Dokploy | Express API only                      |
| `GET /api/powersync/keys`              | JWKS JSON (public key derived from PEM)                 | PowerSync container via `PS_JWKS_URI` |

**Runtime path** ([`apps/api/src/lib/powersync-jwt.ts`](../../apps/api/src/lib/powersync-jwt.ts)):

1. `Buffer.from(POWERSYNC_JWT_PRIVATE_KEY_B64, "base64")` → UTF-8 PEM string
2. `importPKCS8(pem, "RS256")` → private key for signing
3. `createPublicKey(pem)` → public half exported as JWKS at [`GET /api/powersync/keys`](../../apps/api/src/routes/powersync.ts)

PowerSync **never** reads the PEM file or `POWERSYNC_JWT_PRIVATE_KEY_B64`. It only fetches JWKS.

### Anti-confusion: what the PEM is not

| Secret / credential                     | Purpose                          | PEM confusion                                            |
| --------------------------------------- | -------------------------------- | -------------------------------------------------------- |
| `POWERSYNC_JWT_PRIVATE_KEY_B64`         | Signs sync JWTs                  | **This is the PEM topic**                                |
| `DATABASE_URL` / `PS_SOURCE_URI`        | Postgres connection for app data | Different secret — DB password, not JWT key              |
| `PS_STORAGE_URI`                        | Postgres `powersync` internal DB | Same DB user/password as source; different database name |
| `MINIO_ACCESS_KEY` / `MINIO_SECRET_KEY` | Inspection photo storage         | Object storage — never store JWT private key here        |
| Better Auth `BETTER_AUTH_SECRET`        | Session signing                  | Separate from PowerSync JWT key                          |

---

## Why the PEM is stored as one-line base64

Environment files and hosting UIs expect **`KEY=value` on a single line**. A multiline PEM breaks parsers, copy/paste, and Dokploy secret fields.

**Multiline PEM** (what OpenSSL writes to disk — do **not** paste this into `.env` or Dokploy):

```
-----BEGIN PRIVATE KEY-----
MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC...
(many lines)
-----END PRIVATE KEY-----
```

**One-line env value** (what `POWERSYNC_JWT_PRIVATE_KEY_B64` expects):

```
POWERSYNC_JWT_PRIVATE_KEY_B64=LS0tLS1CRUdJTiBQUklWQVRFIEtFWS0tLS0tCk1JSUV2Z0lC...
```

The one-liner is the **entire PEM file** (including `BEGIN`/`END` lines) base64-encoded. At runtime Express decodes it back to the multiline PEM string.

```mermaid
flowchart LR
  subgraph disk [On_disk_gitignored]
    Multi["Multiline PEM file\nBEGIN / END lines"]
  end
  subgraph env [Env_Dokploy]
    OneLine["POWERSYNC_JWT_PRIVATE_KEY_B64\nsingle scalar line"]
  end
  subgraph runtime [API_startup]
    Decoded["UTF-8 PEM string\nsame as file contents"]
  end
  Multi -->|"base64 -A or PowerShell"| OneLine
  OneLine -->|"Buffer.from B64 decode"| Decoded
  Decoded --> Import["importPKCS8"]
```

Encoding is **lossless** — the decoded string includes `BEGIN`/`END` headers; we are not base64-encoding only the raw key bytes.

**Why not multiline in `.env`?**

- `.env` parsers treat newlines as end-of-value or new variables
- Dokploy and CI secret UIs are single-line text fields
- Copy/paste from email or chat often corrupts line breaks
- Shell `export` and Docker Compose variable substitution expect scalars

**Correct encode commands** (see [Generate a PKCS8 PEM](#generate-a-pkcs8-pem)):

- Git Bash: `openssl base64 -A -in secrets/powersync-jwt-local.pem` (`-A` = one line, no wraps)
- PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("secrets/powersync-jwt-local.pem"))`

**Do not use `certutil -encode`** on Windows — it wraps the file as a certificate blob, not the raw PEM bytes the API expects.

---

## Ephemeral vs stable key

```mermaid
flowchart TD
  Start[API_process_starts] --> Check{B64_set?}
  Check -->|no| Ephemeral["generateKeyPair RS256\nin memory only"]
  Check -->|yes| Stable["decode B64 → importPKCS8\ncached key set"]
  Ephemeral --> Restart["Every API restart\nnew key material"]
  Stable --> Persist["Same signatures\nacross restarts"]
  Restart --> Symptom["Existing JWTs invalid\nuntil new token fetch"]
  Persist --> HostedOK["Required for Dokploy"]
```

| Mode          | When                                     | Behaviour                                                                                            |
| ------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| **Ephemeral** | `POWERSYNC_JWT_PRIVATE_KEY_B64` is empty | [`loadKeySet()`](../../apps/api/src/lib/powersync-jwt.ts) calls `generateKeyPair("RS256")` in memory |
| **Stable**    | `B64` set to a generated PEM one-liner   | Same key across API restarts; required on Dokploy                                                    |

**Ephemeral is OK for:** throwaway local dev, quick tests, CI without sync.

**Ephemeral is wrong for:** production, development Dokploy, any environment where the API restarts during active sync sessions.

**Symptoms of ephemeral or rotated key:**

- API restart → existing JWTs fail verification until the PWA fetches a new token from `/api/powersync/token`
- After changing `B64` on hosted → all connected clients must re-authenticate sync
- `kid` in JWKS may stay the same (`conmon-powersync-dev`) but the underlying key material changed — PowerSync caches JWKS briefly; restart API and refresh client token after rotation

Multi-key JWKS rotation (overlap old + new public keys) is **not implemented** — plan a maintenance window if you rotate the hosted PEM.

---

## Generate a PKCS8 PEM

Outputs: gitignored `secrets/powersync-jwt-local.pem` (or `secrets/powersync-jwt-production.pem` for Dokploy). Header must be `BEGIN PRIVATE KEY`. Copy the **one-line** base64 into `.env`, `.env.production`, or Dokploy. Restart the **API** after changing `.env`. PowerSync does not read the PEM file; it uses JWKS.

`*.pem` is gitignored. Never commit `.env` / `.env.production`.

### Git Bash / Linux

```bash
mkdir -p secrets
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out secrets/powersync-jwt-local.pem
openssl base64 -A -in secrets/powersync-jwt-local.pem
```

For production, change `-out` to `secrets/powersync-jwt-production.pem` and run `base64 -A` on that file.

### PowerShell

If `openssl` is not on PATH, use Git's binary:

```powershell
$openssl = "C:\Program Files\Git\usr\bin\openssl.exe"
New-Item -ItemType Directory -Force secrets | Out-Null
& $openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out secrets/powersync-jwt-local.pem
[Convert]::ToBase64String([IO.File]::ReadAllBytes("secrets/powersync-jwt-local.pem"))
```

### cmd.exe

Do **not** use `certutil -encode` for this — it wraps the file as a certificate blob, not a raw PEM one-liner.

```bat
mkdir secrets 2>nul
"C:\Program Files\Git\usr\bin\openssl.exe" genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out secrets\powersync-jwt-local.pem
"C:\Program Files\Git\usr\bin\openssl.exe" base64 -A -in secrets\powersync-jwt-local.pem
```

If openssl is missing, encode with PowerShell from cmd:

```bat
powershell -NoProfile -Command "[Convert]::ToBase64String([IO.File]::ReadAllBytes('secrets\powersync-jwt-local.pem'))"
```

Paste into `POWERSYNC_JWT_PRIVATE_KEY_B64=`. Dokploy: Environment on `your-app-production` / `your-app-development`, then **redeploy**. Hosted runtime is Dokploy env, not the gitignored file on your laptop.

**Where to store**

| Place                                                      | Role                                               |
| ---------------------------------------------------------- | -------------------------------------------------- |
| `secrets/powersync-jwt-local.pem` + root `.env`            | Local                                              |
| `.env.production` + `secrets/powersync-jwt-production.pem` | Optional laptop copy; **still paste into Dokploy** |
| Dokploy Environment                                        | Running production / development                   |
| Password manager                                           | Backup of the hosted PEM                           |
| Git / `.env.example` / MinIO                               | Never                                              |

---

## Environment variables

Who reads them: **`app`** = Express (JWT + token `endpoint`). **`powersync`** = sync container (`!env` in `powersync/config.yaml`). Empty `PS_*` on the PowerSync container causes **exit 150** (undefined `!env`).

See also: [What the PEM file is](#what-the-pem-file-is-and-what-consumes-it), [Why one-line base64](#why-the-pem-is-stored-as-one-line-base64), [Ephemeral vs stable key](#ephemeral-vs-stable-key).

### App (`POWERSYNC_*`)

| Variable                        | Who   | What it does                                                            | Local                   | Dokploy production                      | If wrong / empty                                                                      |
| ------------------------------- | ----- | ----------------------------------------------------------------------- | ----------------------- | --------------------------------------- | ------------------------------------------------------------------------------------- |
| `POWERSYNC_URL`                 | `app` | Put in the token as `endpoint`. PWA prefers this over Vite.             | `http://localhost:8080` | `https://sync.mydomain.com` | Client talks to the wrong host or localhost in production                             |
| `POWERSYNC_JWT_ISS`             | `app` | JWT `iss` claim. Must match what you intend PowerSync/auth to trust.    | `http://localhost:3000` | `https://app.mydomain.com`  | Token rejected                                                                        |
| `POWERSYNC_JWT_AUD`             | `app` | JWT `aud`. Must match `PS_AUTH_AUD`.                                    | `powersync`             | `powersync`                             | Token rejected                                                                        |
| `POWERSYNC_JWT_PRIVATE_KEY_B64` | `app` | PKCS8 PEM as one-line base64. Signs tokens; public half served as JWKS. | gitignored `.env`       | Dokploy env (stable)                    | Empty → ephemeral key (OK local only). Rotate hosted → clients must fetch a new token |

**Development stack:** `POWERSYNC_URL=https://sync.staging-app.mydomain.com`, `POWERSYNC_JWT_ISS=https://staging-app.mydomain.com`.

### PowerSync service (`PS_*`)

| Variable         | Who         | What it does                                                                      | Local                                                 | Dokploy                                | If wrong / empty                                          |
| ---------------- | ----------- | --------------------------------------------------------------------------------- | ----------------------------------------------------- | -------------------------------------- | --------------------------------------------------------- |
| `PS_SOURCE_URI`  | `powersync` | Postgres URI for **app data** (`conmon_db`). Compose can build from `POSTGRES_*`. | `postgresql://USER:PASS@db:5432/conmon_db`            | Same, **`db`** hostname, real password | Replication fails. URL-encode `@ : / # %` in the password |
| `PS_STORAGE_URI` | `powersync` | Postgres URI for PowerSync **internal** DB `powersync` (created by init).         | `postgresql://USER:PASS@db:5432/powersync`            | Same user/password as source           | Service cannot store sync state                           |
| `PS_JWKS_URI`    | `powersync` | Where to fetch public keys.                                                       | `http://host.docker.internal:3000/api/powersync/keys` | `http://app:3000/api/powersync/keys`   | Cannot verify JWTs. Not the public `https://tracker…` URL |
| `PS_AUTH_AUD`    | `powersync` | Allowed JWT audience.                                                             | `powersync`                                           | `powersync`                            | Must equal `POWERSYNC_JWT_AUD`                            |

Do not leave `PS_JWKS_URI` / `PS_AUTH_AUD` **blank** in `.env` — Compose `:-` defaults are skipped when the variable is set empty.

### Source vs `DATABASE_URL` vs storage

`PS_SOURCE_URI` is PowerSync's connection to **app data**. It uses the **same Postgres user, password, and database** as the API (`conmon_db` / `POSTGRES_*`). It is not a second password.

It is not always the same **string** as `DATABASE_URL`:

| URI                           | Typical shape                                            | Notes                                                                                                    |
| ----------------------------- | -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL` (API / Prisma) | `postgresql://USER:PASS@db:5432/conmon_db?schema=public` | Prisma adds `?schema=public`. Hosted Compose uses hostname `db`.                                         |
| Local host `DATABASE_URL`     | `postgresql://…@localhost:5434/conmon_db?schema=public`  | Host tools only. **Do not** paste this into `PS_*`.                                                      |
| `PS_SOURCE_URI`               | `postgresql://USER:PASS@db:5432/conmon_db`               | Same DB as the API; omit `?schema=public`.                                                               |
| `PS_STORAGE_URI`              | `postgresql://USER:PASS@db:5432/powersync`               | **Different database name** (`powersync`, created by `powersync-db-init`). Same user/password as source. |

Postgres authenticates the **user**, not "the `powersync` database." Do not invent a storage-only password.

URL-encode `@ : / # %` in the password. Prefer **omitting** `PS_SOURCE_URI` and `PS_STORAGE_URI` so Compose builds them from `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB`. Set them only if you override by hand. Never set them to an empty string (`!env` then fails).

### What `PS_JWKS_URI` is

`PS_JWKS_URI` is the URL the **PowerSync container** uses to fetch **public keys** (JWKS) so it can verify JWTs the PWA presents. The browser does not call this URL for verification. Full flow: [Auth flow](#auth-flow).

Hosted Compose (including a production prototype on Dokploy): `http://app:3000/api/powersync/keys` — Docker DNS name `app`, container port `3000`. Local `docker:infra:up` + `bun dev`: `http://host.docker.internal:3000/api/powersync/keys`.

Do **not** set `https://app.mydomain.com/api/powersync/keys` here. That is the public Traefik path; PowerSync must fetch JWKS on the Docker network. An empty value skips Compose defaults and PowerSync exits 150.

### Dokploy domains and ports

Public `https://sync.mydomain.com` uses HTTPS **443** (Traefik `websecure`). The PowerSync process listens on **8080** inside the container.

| Public host                    | Attach to service | Dokploy **Add Domains** container port |
| ------------------------------ | ----------------- | -------------------------------------- |
| `app.mydomain.com`      | `app`             | **3000**                               |
| `sync.app.mydomain.com` | `powersync`       | **8080**                               |

Do not put 443 in the Dokploy domain port field — that is Traefik on the VPS.

[`compose/docker-compose.prod.yml`](../../compose/docker-compose.prod.yml) already sets Traefik `Host()` labels for both hosts. If routing already works after deploy, skip a second Dokploy domain row (duplicate routers). If the UI requires a row for the sync host, still use **8080** on **`powersync`**. Putting the sync host on `app` sends those requests to Express, which does not speak PowerSync.

Development: `sync.staging-app.mydomain.com` → same **8080** / `powersync` mapping.

### Vite (browser build)

| Variable             | Who               | What it does                                                                                                                                                                           |
| -------------------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `VITE_POWERSYNC_URL` | Vite **dev** only | Fallback if the token has no `endpoint`. Default `http://localhost:8080`. **Do not set on the Docker image build** — a baked localhost would break hosted PWAs. Token `endpoint` wins. |

---

## Troubleshooting

### JWT and auth failures

| Symptom                                        | Likely cause                                                | Fix                                                                                                 |
| ---------------------------------------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Login works, sync fails immediately            | `PS_JWKS_URI` wrong (public URL instead of Docker-internal) | Use `http://app:3000/api/powersync/keys` on Dokploy; `http://host.docker.internal:3000/...` locally |
| Token rejected / auth errors in PowerSync logs | `POWERSYNC_JWT_AUD` ≠ `PS_AUTH_AUD`, or `iss` mismatch      | Align `powersync` and `POWERSYNC_JWT_*` vars per env tables above                                   |
| Sync broke after API redeploy (hosted)         | Ephemeral key (`B64` empty) or accidental key rotation      | Set stable `POWERSYNC_JWT_PRIVATE_KEY_B64`; clients re-fetch token                                  |
| PowerSync container exits 150                  | Empty `PS_JWKS_URI`, `PS_AUTH_AUD`, or other `!env` vars    | Do not leave `PS_*` blank in `.env` — unset or set real values                                      |
| After PEM rotation                             | Old JWTs invalid                                            | Redeploy API with new `B64`; users sign out/in or wait for token refresh                            |

### Replication and bootstrap failures

When sync fails after login, check the **PowerSync service and Postgres first** — client errors such as `[PSYNC_S2302]` usually mean the download path is broken on the server, not the upload queue.

Canonical guide: **[powersync-troubleshooting.md](./powersync-troubleshooting.md)** — bootstrap order, post-migrate FAQ, diagnostic checklist, S2302/S1120 replication-slot chain, and badge meanings.

Quick Docker commands: [compose/README.md](../../compose/README.md).

---

## Verify

```bash
curl -s https://app.mydomain.com/api/powersync/keys
# JSON with a "keys" array

curl -sI https://sync.app.mydomain.com
# TLS for the sync host, not Traefik's default page
```

Local JWKS: `http://localhost:3000/api/powersync/keys` while `bun dev` is running.

Browser: sign in → sync badge **Online & Synced** → Network shows a stream to `localhost:8080` or `sync.tracker…`.

Init container: **Exited (0)** is healthy. PowerSync logs: `Service started` and `Loaded sync config` without fatal sync-rules errors.

---

## Operator checklist

- [ ] Generate **separate** PEM for local vs production vs development Dokploy
- [ ] Paste **one-line** base64 into `POWERSYNC_JWT_PRIVATE_KEY_B64` (not multiline PEM in Dokploy) — see [Why one-line base64](#why-the-pem-is-stored-as-one-line-base64)
- [ ] Store `.pem` in password manager; never git / MinIO / `.env.example`
- [ ] Set `PS_JWKS_URI` to Docker-internal URL (`http://app:3000/...`), not public Traefik URL
- [ ] Restart **API** after changing `B64` (PowerSync container does not need the private key)
- [ ] Verify `curl …/api/powersync/keys` returns JSON `keys` array
- [ ] Run `docker:infra:post-migrate` after Prisma migrations on fresh machines

---

## Related

- [powersync-troubleshooting.md](./powersync-troubleshooting.md) — local and hosted sync failure diagnosis
- [docs/product/deployment.md](../product/deployment.md) — DNS, compose files, Dokploy env list
- [dokploy-production-setup.md](./dokploy-production-setup.md)
- [compose/README.md](../../compose/README.md)
- [powersync/config.yaml](../../powersync/config.yaml) / [powersync/sync-rules.yaml](../../powersync/sync-rules.yaml)
