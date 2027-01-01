# Dokploy terminal, shells, and seeding

> **ConMon (this repo):** Run seeds from the monorepo root in the `app` container (`cd /app`). Demo lifecycle: `bun run seed` or `bun run seed:demo` (all roles + password sync), `bun run seed:sync-passwords`, `bun run seed:strip-demo` (remove Manager + Artisan). See [dokploy-production-setup.md](./dokploy-production-setup.md) and [deployment.md](../product/deployment.md).

## Goal

Use Dokploy’s Docker Terminal confidently: understand `/bin/sh`, run `bun` commands in the right directory, seed **ConMon demo users**, fix “Invalid email or password”, and manage credentials without guessing.

### ConMon quick reference (`app` container)

| Action | Command |
| ------ | ------- |
| Full demo roster + password sync | `cd /app && bun run seed:demo` |
| Sync passwords after env change | `cd /app && bun run seed:sync-passwords` |
| Remove Manager + Artisan demo users | `cd /app && bun run seed:strip-demo` |
| Admin-only (no demo roster) | `cd /app && bun run seed:admin-only` |

Older template forks may still document `apps/api` + `seed:admin` — not the primary path for this repo (see callouts below).

## Definition — Docker Terminal (Dokploy)

A **web-based shell** attached to **one running container**. You type commands **inside** that container’s filesystem — not on the VPS host and not on your laptop.

**Simple analogy:** You walked into one room of a building. You cannot run the building’s elevator controls from inside a tenant office — you are already *in* the office.

**Experienced view:** Dokploy uses `docker exec` under the hood. The dropdown picks **which container** (`app` vs `db`) and **which shell** (`/bin/sh` vs `bash`).

---

## Pasting commands in the Dokploy terminal

Browser terminals can **block or mishandle paste** — especially on Windows. In the Dokploy `/bin/sh` terminal, **Ctrl+V** works for pasting commands (user-confirmed on Windows). If paste still fails, try Shift+Insert or Ctrl+Shift+V. If you had to type everything by hand before finding the right shortcut, that is a known UX issue, not something you did wrong.

### Step 1 — focus the terminal

Click **inside the black terminal area** (not the container dropdown) until you see a blinking cursor. Paste only works when the terminal has keyboard focus.

### Step 2 — try these paste shortcuts (Windows)

Try in order — different browsers behave differently:

| Method | Windows shortcut / action |
|--------|-------------------------|
| **Ctrl + V** | **Works in Dokploy `/bin/sh` terminal** (user-confirmed on Windows) — try this first |
| **Shift + Insert** | Fallback when Ctrl+V does not work |
| **Ctrl + Shift + V** | Common in Chrome, Edge, Firefox for *web* terminals |
| **Right-click → Paste** | Context menu inside the terminal |

**Simple analogy:** The browser treats the terminal like a secure field — it may refuse paste in some setups. In Dokploy's `/bin/sh` terminal on Windows, **Ctrl+V** is the shortcut that worked; keep Shift+Insert or Ctrl+Shift+V as fallbacks if yours behaves differently.

**Mac:** try **Cmd + Shift + V** or right-click → Paste.

### Step 3 — paste one line at a time

Multi-line blocks from the lessons (several lines of `bun -e "..."`) are the hardest to paste. The terminal may:

- paste only the first line,
- run lines immediately as they arrive, or
- garble quotes.

**Prefer one-liners** — same result, easier to paste:

```sh
cd /app && printenv | grep -E 'SEED_|DATABASE_URL'
```

```sh
cd /app && bun run seed:demo
```

```sh
cd /app && bun run seed:sync-passwords
```

Type or paste **one line**, press **Enter**, wait for the prompt, then the next line.

### Step 4 — if paste still fails: alternatives

| Option | How | Paste works? |
|--------|-----|----------------|
| **A. One-liner + manual** | Copy only `cd /app/apps/api && bun run seed:admin` — short enough to type | Try **Ctrl+V** first |
| **B. SSH from your PC** | PuTTY, Windows Terminal, or VS Code → SSH to VPS → `docker exec -it <app-container> sh` | **Ctrl+V** usually works in a real local terminal |
| **C. Dokploy Logs** | View output without terminal | N/A — for reading only |

**SSH example** (from VPS host, not inside container):

```bash
docker exec -it your-app-staging-dibtcu-app-1 sh -c "cd /app/apps/api && bun run seed:admin:reset"
```

Paste that entire line in **Windows Terminal** or PuTTY on your machine — much more reliable than the Dokploy web UI.

### What not to paste

| Avoid | Why |
|-------|-----|
| Markdown fences ` ``` ` | Not part of the command |
| Leading `$` or `#` from tutorials | Shell will treat them as text or comments |
| Windows line endings in multi-line `bun -e` | Breaks JavaScript strings |
| Very long blocks in one go | Use `seed:admin:reset` script instead of inline `bun -e` |

### Copy-paste checklist

1. Copy **only** the command line (no backticks, no `$` prefix).
2. Click inside Dokploy terminal.
3. Try **Ctrl+V** (works in Dokploy `/bin/sh` on Windows), then **Shift+Insert** or **Ctrl+Shift+V** if needed.
4. Press **Enter** once.
5. For multi-step work, use `&&` on one line or repeat for each command.

**Recommendation:** For routine ops, memorize or bookmark these three one-liners:

```sh
cd /app/apps/api && printenv | grep SEED_ADMIN
cd /app/apps/api && bun run seed:admin
cd /app/apps/api && bun run seed:admin:reset
```

---

## `/bin/sh` vs Bash — which button to click?

| Shell | In our image? | When to use |
|-------|---------------|-------------|
| **`/bin/sh`** | Yes (Alpine Linux) | **Default for this project** — see [Recommendation](#recommendation--which-shell-should-i-use) |
| **Bash** | No (unless you install it) | Only after you install it — same commands, different program |

**Definition — shell:** A program that reads text commands and runs them. `/bin/sh` is the POSIX standard shell; Bash is a larger, common shell on Ubuntu desktops and WSL.

**Why Alpine has no Bash:** Our production image [`docker/Dockerfile.app`](../docker/Dockerfile.app) uses `oven/bun:1.3-alpine` — small and secure. Alpine ships `sh`, not `bash`.

**Prompt looks like:** `/ #` or `/app/apps/api #` — that is normal.

---

## Recommendation — which shell should I use?

**Short answer:** Use **`/bin/sh`** in Dokploy for all your-product tasks (seed, migrations, debugging). You do **not** need to install Bash.

### Why we recommend `/bin/sh`

| Reason | What it means for you |
|--------|------------------------|
| **Already installed** | Works on every deploy — no setup step |
| **Same commands** | `cd`, `bun run`, `printenv` behave the same as in Bash for our scripts |
| **Smaller image** | Fewer packages = smaller attack surface and faster pulls |
| **Docs match production** | Lessons and copy-paste blocks assume `/bin/sh` |

**Simple analogy:** `/bin/sh` is the key that came with the apartment. Bash is an optional lock you can buy and screw on — the door opens the same way for what we need (seed admin, check env, run Bun).

**Experienced view:** Shell choice does not change Node/Bun, Prisma, or Postgres. It only changes which interpreter parses your one-liners. Our operations are shell-agnostic.

### Decision guide

```mermaid
flowchart TD
  Start[Open Dokploy Docker Terminal]
  Start --> PickContainer[Select app container ...-app-1]
  PickContainer --> NeedBash{Do you need Bash-only features?}
  NeedBash -->|No - seeding, bun, printenv| UseSh[Select /bin/sh]
  NeedBash -->|Yes - habit or advanced shell scripts| Install{Bash in Dockerfile?}
  Install -->|No| Temp[apk add bash - lost on redeploy]
  Install -->|Yes| Df[RUN apk add bash in Dockerfile.app]
  UseSh --> Run[cd /app/apps/api && bun run seed:admin]
  Temp --> Run
  Df --> Run
```

| Your situation | What to do |
|----------------|------------|
| First time in Dokploy Terminal | **`/bin/sh`** — ignore Bash button until you install Bash |
| Seeding admin or resetting password | **`/bin/sh`** |
| Bash button shows `executable file not found` | Expected — use **`/bin/sh`**, or install Bash (below) |
| Tutorial says `bash` or `apt install` | Our image is **Alpine** — use **`sh`** and **`apk add`** |
| You want Bash forever on every deploy | Add `RUN apk add --no-cache bash` to Dockerfile, then redeploy |
| You installed Bash with `apk add` once | Works until next redeploy — then install again or use Dockerfile |

### What not to do

| Mistake | Why it fails |
|---------|--------------|
| Click **Bash** before installing it | `exec: "bash": executable file not found` |
| Run `apt install bash` inside container | Alpine uses **`apk`**, not `apt` |
| Run `docker ps` inside app terminal | Docker CLI is on the **host**, not in the app image |
| Expect redeploy to keep `apk add bash` | Redeploy replaces the container from the image — manual installs are wiped |

### Default workflow (memorize this)

Every time you open Dokploy Terminal for your-product:

1. Container: **`your-app-staging-dibtcu-app-1`** (or `...-app-1` for your stack)
2. Shell: **`/bin/sh`**
3. Click inside the terminal, then paste with **Ctrl+V** (see [Pasting commands](#pasting-commands-in-the-dokploy-terminal))
4. Commands (one line each — press Enter after each):

```sh
cd /app/apps/api && printenv | grep SEED_ADMIN
cd /app/apps/api && bun run seed:admin
cd /app/apps/api && bun run seed:admin:reset
```

That is the full path. No Bash required.

### When installing Bash *is* reasonable

- You are comfortable editing `Dockerfile.app` and want the Dokploy **Bash** button to always work.
- You run complex shell scripts that need Bash-only syntax (`[[ ]]`, arrays).
- You are debugging and prefer Bash line-editing — **temporary** `apk add bash` is fine; just know it vanishes on redeploy.

For day-to-day your-product ops (seed, login fix, env checks), **stay on `/bin/sh`**.

---

## Optional — installing Bash

> **Read first:** [Recommendation — which shell should I use?](#recommendation--which-shell-should-i-use) — most people should **not** install Bash.

Install Bash only if the recommendation section says you need it (Bash-only scripts, permanent preference after Dockerfile change, or temporary comfort while debugging).

### Two ways to get Bash

| Approach | Survives redeploy? | Best for |
|----------|-------------------|----------|
| **A. Install inside running container** | **No** — gone when container is recreated | Quick one-off session |
| **B. Add to `Dockerfile.app`** | **Yes** — every new image has Bash | Permanent preference |

### A — Temporary install (Dokploy Terminal)

1. Open terminal → **`...-app-1`** → **`/bin/sh`** (you must start with `sh` — Bash is not there yet).
2. Install Bash (Alpine package manager `apk`):

```sh
apk add --no-cache bash
```

3. Confirm:

```sh
which bash
# /bin/bash

bash --version
```

4. **Close the terminal tab** and open a **new** Dokploy terminal session.
5. In the shell dropdown, select **Bash** instead of `/bin/sh`.

You should get a prompt like `bash-5.2#` instead of `/ #`.

**What disappears:** The next `docker compose up --build`, redeploy, or container restart creates a **fresh** container from the image — Bash is gone unless you used approach B.

### B — Permanent install (change the image)

Add one line to the **`runner`** stage in [`docker/Dockerfile.app`](../docker/Dockerfile.app), after `FROM oven/bun:1.3-alpine AS runner`:

```dockerfile
RUN apk add --no-cache bash
```

Commit, push, redeploy. Every new container will have `/bin/bash` and Dokploy’s **Bash** button works without manual `apk add`.

**Trade-off:** Slightly larger image (~2–3 MB). No effect on the running API.

---

## Commands after Bash is installed

For **everything we do in this project**, commands are **the same** in `sh` and Bash:

```sh
printenv | grep SEED_ADMIN
cd /app/apps/api
bun run seed:admin
bun run seed:admin:reset
```

| Task | `/bin/sh` | Bash (after install) |
|------|-----------|----------------------|
| Change directory | `cd /app/apps/api` | `cd /app/apps/api` |
| Run seed | `bun run seed:admin` | `bun run seed:admin` |
| List env vars | `printenv \| grep SEED_ADMIN` | `printenv \| grep SEED_ADMIN` |
| One-liner with `&&` | `cd /app/apps/api && bun run seed:admin` | same |
| Exit terminal | `exit` or Ctrl+D | `exit` or Ctrl+D |

**Dokploy host SSH** (from the VPS, not inside the container) can use Bash explicitly:

```bash
# Before Bash in image — use sh -c
docker exec -it your-app-staging-dibtcu-app-1 sh -c "cd /app/apps/api && bun run seed:admin"

# After Bash in image — optional bash -c
docker exec -it your-app-staging-dibtcu-app-1 bash -c "cd /app/apps/api && bun run seed:admin"
```

Both forms do the same thing; only the **shell program** changes.

### Small syntax differences (rarely matter here)

| Feature | `/bin/sh` (Alpine `ash`) | Bash |
|---------|--------------------------|------|
| Prompt | Often `/ #` | Often `bash-5.2#` |
| Arrays | Limited | `arr=(a b c)` |
| Conditionals | `if [ ... ]; then` | `if [[ ... ]]; then` also works |
| History / editing | Basic | Richer line editing |

Our seed scripts and `bun` commands do not depend on Bash-only syntax.

### Installing other tools (same pattern)

Alpine uses `apk`, not `apt` (Debian/Ubuntu):

```sh
# Wrong on Alpine (Debian command)
apt install curl   # ❌ not found

# Correct on Alpine
apk add --no-cache curl   # ✅
```

Requires root inside the container (default in Dokploy terminal). Like Bash, packages installed with `apk` in a **running** container are lost on recreate unless added to the Dockerfile.

**Back to the recommendation:** Unless you added Bash to the Dockerfile, default to **`/bin/sh`** for every session. Installing Bash temporarily is optional; it is not required for seeding or login fixes.

---

## Why `docker: not found` inside the terminal?

You opened the terminal **inside** `your-app-staging-dibtcu-app-1` (the **app** container). That container only has your API, Bun, and app files — **not** the Docker CLI.

| Where you are | Can run `docker ps`? | Can run `bun run seed:admin`? |
|---------------|----------------------|-------------------------------|
| VPS SSH (host) | Yes | Only via `docker exec ...` |
| Dokploy → **app** container → `/bin/sh` | **No** | **Yes** (after `cd /app/apps/api`) |
| Dokploy → **db** container | No | No (use `psql` for SQL) |

**Simple analogy:** Inside a shipped package you cannot call the shipping company’s warehouse system — you just use what is in the box.

---

## App container vs `db` container — which terminal?

Your stack has **two** containers ([`compose/docker-compose.yml`](../compose/docker-compose.yml)):

| Container name (example) | Service | What it is |
|--------------------------|---------|------------|
| `your-app-staging-dibtcu-**app**-1` | `app` | API + dashboard + **Bun**, Prisma, seed scripts |
| `your-app-staging-dibtcu-**db**-1` | `db` | **PostgreSQL only** — stores data |

```mermaid
flowchart LR
  subgraph app_container [app container]
    Bun[Bun runtime]
    Seed[seed.ts / Prisma Client]
    API[Hono API]
    Bun --> Seed
    Seed -->|SQL over network| DB
    API --> DB
  end
  subgraph db_container [db container]
    DB[(PostgreSQL)]
  end
```

### Does seeding run on `app` or `db`?

**Seeding runs on the `app` container — never on `db`.**

**Why:** `bun run seed:admin` executes TypeScript that uses Prisma and Better Auth to hash passwords and insert rows. That code lives in the **app image**. The `db` container only runs Postgres — it has no Bun, no `seed.ts`, and no `SEED_ADMIN_*` env vars.

The app connects to the database over the Docker network hostname `db` (see `DATABASE_URL` in compose).

**Simple analogy:** The **app** is the waiter who writes orders; the **db** is the kitchen ledger. You do not teach the ledger to take orders — you talk to the waiter.

### Command cheat sheet

#### `app` container (`...-app-1`) — **use this for almost everything**

Shell: **`/bin/sh`**

| Task | Command |
|------|---------|
| Check seed env vars | `cd /app/apps/api && printenv \| grep SEED_ADMIN` |
| Create admin (first time) | `cd /app/apps/api && bun run seed:admin` |
| Update admin password | `cd /app/apps/api && bun run seed:admin:reset` |
| Create agent | `cd /app/apps/api && bun run seed:agent` |
| Run migrations manually | `cd /app/packages/database && bunx prisma migrate deploy` |
| Health check from inside | `wget -qO- http://localhost:3000/api/health` |
| List app files | `ls -la /app/apps/api` |

#### `db` container (`...-db-1`) — **database only, optional**

Shell: **`/bin/sh`** (Postgres Alpine image)

| Task | Command |
|------|---------|
| Open SQL prompt | `psql -U $POSTGRES_USER -d $POSTGRES_DB` |
| List tables | `psql -U $POSTGRES_USER -d $POSTGRES_DB -c '\dt'` |
| Count users | `psql -U $POSTGRES_USER -d $POSTGRES_DB -c 'SELECT email, role FROM "user";'` |
| Delete a user (SQL) | `psql -U $POSTGRES_USER -d $POSTGRES_DB -c 'DELETE FROM "user" WHERE email = '\''admin@admin.com'\'';'` |

`POSTGRES_USER` and `POSTGRES_DB` are set inside the `db` container from Dokploy env vars.

**On `db` these do NOT work:**

| Command | Why |
|---------|-----|
| `bun run seed:admin` | No Bun in db image |
| `printenv \| grep SEED_ADMIN` | Seed vars are on **app**, not db |
| `cd /app/apps/api` | Path does not exist in db image |
| `docker ps` | Docker CLI is on VPS host only |

### Which container for common goals?

| Goal | Container |
|------|-----------|
| Seed admin / fix login password | **`app`** |
| Check `SEED_ADMIN_*` values | **`app`** |
| Inspect raw database rows | **`db`** (psql) |
| Wipe staging DB completely | **`db`** or host `docker volume` (destructive) |
| View API application logs | Dokploy **Logs** tab → **`app`** |
| View Postgres logs | Dokploy **Logs** tab → **`db`** |

**Recommendation:** Stay in the **`app`** container for seeding and Bun. Open **`db`** only when you need direct SQL debugging.

---

Built by [`docker/Dockerfile.app`](../docker/Dockerfile.app). Entrypoint [`docker/docker-entrypoint.sh`](../docker/docker-entrypoint.sh) runs migrations, then starts the API.

| Path | What it is |
|------|------------|
| `/app` | Application root (WORKDIR) |
| `/app/apps/api` | **Run seeds and Bun scripts here** |
| `/app/apps/api/dist/index.js` | Compiled API (what `bun dist/index.js` runs) |
| `/app/apps/dashboard/dist` | Built React SPA (HTML, CSS, JS) |
| `/app/node_modules` | Shared dependencies |

**Definition — working directory (`cd`):** The folder commands run relative to. `package.json` scripts in `apps/api` expect you to be in `/app/apps/api`.

---

## What is `bun` in the container?

**Bun** is the JavaScript runtime (like Node.js) used to run the API and one-off scripts.

```sh
cd /app/apps/api
bun run seed:admin
```

| Part | Meaning |
|------|---------|
| `cd /app/apps/api` | Go to the API package (where `package.json` and `seed.ts` live) |
| `bun run` | Execute a script from `package.json` `"scripts"` |
| `seed:admin` | Script name → runs `bun run seed.ts` |

**Other useful scripts** (same directory):

| Script | Purpose |
|--------|---------|
| `bun run seed:admin` | Create admin **only if email does not exist** |
| `bun run seed:admin:reset` | Create admin **or update password** from current `SEED_ADMIN_*` |
| `bun run seed:agent` | Create agent user (skip if exists) |
| `bunx prisma migrate deploy` | Apply DB migrations (entrypoint does this on every start) |

---

## Environment variables (`SEED_ADMIN_*`)

**Definition — environment variable:** A key/value pair injected into the process by the host (Dokploy). Your app reads them via `process.env.SEED_ADMIN_EMAIL`, etc.

Set in **Dokploy → your app → Environment** (forwarded by [`compose/docker-compose.yml`](../compose/docker-compose.yml)):

```env
SEED_ADMIN_EMAIL=admin@admin.com
SEED_ADMIN_PASSWORD=password123
SEED_ADMIN_NAME=Admin
```

**Important:** Values in `apps/api/.env.example` are **local dev defaults only**. Staging uses whatever you typed in Dokploy.

### Verify vars inside the container

```sh
printenv | grep SEED_ADMIN
```

You should see all three. Empty output → set vars in Dokploy → **Save → Redeploy** → open a **new** terminal session.

---

## Seeding workflow (first admin)

**Prerequisites:** `app` container **Up**; `curl https://staging-app.mydomain.com/api/health` returns `{"status":"ok"}`.

1. Dokploy → **Docker Terminal**
2. Container: **`...-app-1`** (not `db`)
3. Shell: **`/bin/sh`**
4. Run (one line — easier to paste; see [pasting commands](#pasting-commands-in-the-dokploy-terminal)):

```sh
cd /app/apps/api && printenv | grep SEED_ADMIN && bun run seed:admin
```

Or reset password after changing `SEED_ADMIN_*`:

```sh
cd /app/apps/api && bun run seed:admin:reset
```

**Success output:**

- `✅ Created admin user: admin@admin.com` — new user
- `User admin@admin.com already exists, skipping.` — user already in DB (see next section)

5. Log in at `https://staging-app.mydomain.com/login` with the **email and password from Dokploy**, not from an old note.

---

## “Invalid email or password” after seeding

Better Auth returns this when the email is missing **or** the password hash does not match.

### Common cause: `seed:admin` does not update passwords

[`apps/api/seed.ts`](../apps/api/seed.ts) **skips** if the email already exists. It does **not** read the new password from env on a second run.

| What you did | What happened |
|--------------|---------------|
| Seeded with `password=A`, then changed Dokploy to `password=B`, redeployed, ran `seed:admin` again | DB still has password **A** |
| Tried `admin@admin.com` / `password123` from `.env.example` | Dokploy may have used **different** values when seed ran |

### Fix — sync password from current env

```sh
cd /app/apps/api
bun run seed:admin:reset
```

Expected: `✅ Updated admin credentials for admin@admin.com`

Then test login again.

### Verify from your laptop (optional)

```bash
curl -s -X POST "https://staging-app.mydomain.com/api/auth/sign-in/email" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@admin.com","password":"password123"}'
```

Success includes a `token` or session fields — not `INVALID_EMAIL_OR_PASSWORD`.

### Auth URL mismatch (less common)

For browser login, also confirm in Dokploy:

```env
BETTER_AUTH_URL=https://staging-app.mydomain.com
CLIENT_ORIGIN=https://staging-app.mydomain.com
```

Must match the URL in the address bar exactly (scheme + host, no trailing path).

---

## If I change `SEED_ADMIN_*` and redeploy, what happens?

| Component | Behavior |
|-----------|----------|
| **Running container env** | Updated after redeploy — new pods see new values |
| **PostgreSQL data** | **Unchanged** — users/passwords stay until you change the DB |
| **`seed:admin` on redeploy** | **Not run automatically** — only migrations run in entrypoint |
| **Login password** | Still the **old** hash until you run `seed:admin:reset` or delete the user |

**Simple analogy:** Changing the label on a key rack does not change the keys already cut.

**Safe workflow to rotate admin password:**

1. Update `SEED_ADMIN_PASSWORD` in Dokploy
2. Redeploy
3. Terminal → `cd /app/apps/api && bun run seed:admin:reset`
4. Log in with the new password

---

## How to update credentials

| Goal | Command |
|------|---------|
| Set password to match current `SEED_ADMIN_*` | `bun run seed:admin:reset` |
| Change email (new admin) | Set new `SEED_ADMIN_EMAIL`, run `seed:admin` (creates second user) or delete old user first |
| Change display name only | Update `SEED_ADMIN_NAME`, run `seed:admin:reset` |

There is no “change password” UI for the bootstrap admin — use the reset script or DB tools below.

---

## How to remove a user

### Option A — delete one user by email (app container)

```sh
cd /app/apps/api
bun -e "
import { prisma } from './src/lib/prisma.ts';
const email = 'admin@admin.com';
const user = await prisma.user.findUnique({ where: { email } });
if (!user) { console.log('No user'); process.exit(0); }
await prisma.user.delete({ where: { email } });
console.log('Deleted', email);
await prisma.\$disconnect();
"
```

Sessions and credential accounts cascade-delete via Prisma relations.

Then recreate:

```sh
bun run seed:admin
```

### Option B — wipe all users (staging only, destructive)

Connect to **db** container or use SQL against Postgres. Only do this on empty staging when you intend to reset everything.

---

## Host SSH vs Dokploy Terminal

| Task | Dokploy Terminal (`app`, `/bin/sh`) | VPS SSH (host) |
|------|-------------------------------------|----------------|
| Seed admin | `cd /app/apps/api && bun run seed:admin` | `docker exec -it <app-container> sh -c "cd /app/apps/api && bun run seed:admin"` |
| List containers | Not available | `docker ps` |
| View app logs | Use Dokploy **Logs** tab | `docker logs <app-container>` |

Use whichever is easier; the **commands inside** `/app/apps/api` are the same.

---

## Migrations on container start

[`docker/docker-entrypoint.sh`](../docker/docker-entrypoint.sh):

```sh
cd /app/apps/api
bunx prisma migrate deploy
exec "$@"   # then starts: bun dist/index.js
```

You usually **do not** run migrations manually before seeding. If the app is Up and healthy, migrations already applied.

---

## Hands-on checklist

1. Open Dokploy Terminal → `app` container → **`/bin/sh`**
2. `printenv | grep SEED_ADMIN` — all three set
3. `cd /app/apps/api && bun run seed:admin` (first time) or `seed:admin:reset` (fix password)
4. Log in at staging URL with Dokploy credentials
5. If login fails, `curl` sign-in endpoint (see above) before blaming the browser

## What to do next

- [dokploy-production-setup.md](./dokploy-production-setup.md)
- [README.md](../../README.md) (local dev)

## Checklist

- [ ] I read [Recommendation — which shell should I use?](#recommendation--which-shell-should-i-use) and default to **`/bin/sh`** in Dokploy.
- [ ] I seed on the **`app`** container (`...-app-1`), not **`db`**.
- [ ] I know `seed:admin` skips existing users.
- [ ] I use `seed:admin:reset` after changing `SEED_ADMIN_PASSWORD`.
- [ ] I run Bun commands from `/app/apps/api`.
- [ ] I do not expect redeploy alone to change database passwords.
