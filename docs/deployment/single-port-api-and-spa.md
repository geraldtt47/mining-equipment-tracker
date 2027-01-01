# Single port — API and SPA in one container

## Goal

Understand why **ConMon** serves the Vite web app (`apps/web`) and Express API (`apps/api`) on the **same port** in Docker/production, how that differs from local dev, and how requests are routed.

**Prerequisites:** [system architecture](../product/system-architecture.md); SPA serving and `NODE_ENV` bundling are covered in this guide and in `docker/Dockerfile.app`.

---

## Definition — single origin

**Single origin** means the browser sees one scheme + host + port for both the UI and API, e.g. `https://staging-app.mydomain.com`.

| Path | Served by |
|------|-----------|
| `/` | React SPA (`index.html`) |
| `/tickets` | SPA fallback → `index.html` → client router |
| `/assets/index-*.js` | Static file from `apps/web/dist` |
| `/api/health` | Express API |
| `/api/webhooks/postmark` | Express API |

**Simple analogy:** One building, one front door. `/api` is the staff entrance to the back office; everything else is the public lobby handing out the app.

**Experienced view:** Express mounts API routers first, then `express.static(dashboardDist)`, then a catch-all `sendFile(index.html)` for client-side routing ([`apps/api/src/app.ts`](../apps/api/src/app.ts)).

---

## The short answer

In **production/Docker**, one Express process listens on **port 3000** and does two jobs:

1. **`/api/*`** → API routes (tickets, auth, webhooks, AI)
2. **Everything else** → static files from the built Vite PWA (`apps/web/dist`)

The browser visits `https://staging-app.mydomain.com` and gets the SPA; the SPA calls `/api/tickets` on the **same host and port** — no separate API URL.

This is **not** “API and frontend merged into one codebase.” They remain separate apps in the monorepo (`apps/web`, `apps/api`). In Docker they are **packaged into one image** and **served by one Express process on one port**.

---

## Why not two ports in production?

| Benefit | Explanation |
|---------|-------------|
| **Session cookies** | Better Auth cookies are set for the app host. Same origin avoids cross-site cookie and `SameSite` complexity. |
| **CORS** | Web app uses relative `/api` URLs (Vite proxy in dev; same origin in prod). No `CLIENT_ORIGIN` mismatch for browser API calls. |
| **Deploy simplicity** | One Dokploy service, one Traefik route, one health check (`/api/health`). |
| **Cost / complexity** | No separate nginx container just to serve static files. |

**Trade-off:** API and SPA deploy together. You cannot scale or redeploy them independently without splitting later (see root [README](../README.md) — optional future split to API image + CDN).

**When you might split later:** separate API and CDN-hosted SPA at scale, independent deploy cadence, or API used by many clients (mobile already calls the API directly by URL).

---

## Local dev vs production

```mermaid
flowchart TB
  subgraph dev [Local dev — two processes]
    B[Browser]
    V[Vite :5173]
    A[API :3000]
    B --> V
    V -->|proxy /api| A
  end

  subgraph prod [Docker — one process]
    B2[Browser]
    T[Traefik :443]
    E[Express :3000]
    B2 --> T --> E
    E --> API[/api/*]
    E --> SPA[static + index.html fallback]
  end
```

| | Dev | Production |
|--|-----|------------|
| Dashboard | Vite with hot reload (`:5173`) | Pre-built `apps/web/dist/` |
| API | `bun run api:dev` (`:3000`) | Same Bun/Express process |
| Ports | 5173 + 3000 | 3000 only (443 at Traefik edge) |
| API URL in browser | `http://localhost:5173/api/...` (proxied) | `https://host/api/...` |

**Why dev uses two ports:** Vite's dev server (HMR, fast refresh) is a development tool. It is **not** shipped in the Docker image.

Vite proxies API calls in dev ([`apps/web/vite.config.ts`](../apps/web/vite.config.ts)):

```ts
proxy: {
  '/api': 'http://localhost:3000',
},
```

The dashboard always uses relative URLs — works in dev (via proxy) and prod (same server):

```ts
export const api = axios.create({
  baseURL: "/",
  withCredentials: true,
});
```

---

## Request routing (production)

```mermaid
flowchart TD
  R[Incoming request] --> E[Express]
  E --> Q{"/api" prefix?}
  Q -->|Yes| H[API route handlers]
  Q -->|No| S{Static file in dist?}
  S -->|Yes| F[express.static]
  S -->|No| I[send index.html for React Router]
```

Core code in [`apps/api/src/app.ts`](../apps/api/src/app.ts):

```ts
if (isNodeProduction()) {
  app.use(express.static(dashboardDist));
  app.get("{*splat}", (req, res, next) => {
    if (req.path.startsWith("/api")) {
      next();
      return;
    }
    res.sendFile(path.join(dashboardDist, "index.html"));
  });
}
```

**Definitions:**

- **`express.static`** — serves real files (`index.html`, `assets/*.js`, `images/*`).
- **SPA fallback** — for paths like `/tickets` or `/login`, no file exists on disk; server returns `index.html` and React Router renders the right page.
- **API routes registered first** — `/api/*` never hits the SPA fallback.

**Example walkthrough**

1. `GET /api/tickets` → tickets router → JSON.
2. `GET /assets/index-B5n92yIH.js` → file from `dist/assets/`.
3. `GET /login` → no file named `login` → `index.html` → React shows login page.
4. `GET /api/nope` → API 404 JSON `{"error":"Not found"}` (not SPA).

---

## How the Docker image contains both

```mermaid
flowchart LR
  subgraph builder [Docker builder stage]
    Turbo["turbo build<br/>dashboard + api"]
    DashDist["apps/web/dist"]
    ApiDist["apps/api/dist"]
    Turbo --> DashDist
    Turbo --> ApiDist
  end

  subgraph runner [Docker runner stage]
    Image["/app"]
    Image --> ApiDist2["apps/api/dist/index.js"]
    Image --> DashDist2["apps/web/dist"]
  end

  builder --> runner
```

From [`docker/Dockerfile.app`](../docker/Dockerfile.app):

1. **Build** dashboard (Vite → `dist/`) and API (`bun build` → `apps/api/dist/`).
2. **Copy** both into the final image.
3. **Start** one process: `bun dist/index.js` (after migrations in entrypoint).

Only **one port** is exposed (`3000`). Traefik terminates HTTPS and forwards to that port.

**Inside the container (simplified):**

```
/app
├── apps/
│   ├── api/dist/index.js      ← Bun runs this (API + static serving logic)
│   └── dashboard/dist/        ← HTML, JS, CSS for the SPA
│       ├── index.html
│       └── assets/
├── knowledge-base/            ← auto-resolve KB (not served to browsers)
└── packages/shared/
```

See `docker/entrypoint.sh` and `docker/Dockerfile.app` for entrypoint + `CMD` path details.

---

## SPA fallback — why it exists

React Router paths (`/tickets`, `/users`) are **not** real folders on the server. Only `index.html` and `/assets/*` exist on disk.

Without fallback, `GET /tickets` would 404. The catch-all sends `index.html`; the browser loads JS; React Router reads the URL and renders `TicketsPage`.

**Definition — SPA (Single Page Application):** One HTML shell; navigation happens in JavaScript without full page reloads from the server.

---

## Bundle trap: API works but page is blank

If `GET /api/health` works but `GET /` returns JSON `{"error":"Not found"}`, the API bundle was built **without** static-serving code.

**Definition:** `bun build` can evaluate `process.env.NODE_ENV` at **compile time** and remove dead branches. If built incorrectly, `express.static` is stripped even though the container runs with `NODE_ENV=production` at runtime.

**Simple analogy:** The recipe card was printed in “dev mode” and the page about serving the website was left out — the kitchen runs in “prod mode” but only knows how to answer API calls.

**Fix:** `bun build --production --env=disable` + `isNodeProduction()` at runtime ([`apps/api/src/lib/node-env.ts`](../apps/api/src/lib/node-env.ts)). Build stages are documented in `docker/Dockerfile.app`.

---

## What runs at container start

```mermaid
sequenceDiagram
  participant D as Docker
  participant E as entrypoint.sh
  participant P as Prisma migrate
  participant B as bun dist/index.js

  D->>E: start container
  E->>E: cd /app/apps/api
  E->>P: prisma migrate deploy
  P-->>E: OK
  E->>B: exec bun dist/index.js
  Note over B: Listen PORT 3000<br/>API + static SPA
```

---

## Hands-on

### Local (two ports)

```bash
bun run dev   # Turbo: Vite :5173 + API :3000
```

Open `http://localhost:5173` — DevTools Network tab shows `/api/*` going to port 5173 (proxied to 3000).

### Docker (one port)

```bash
cp compose/.env.example compose/.env
docker compose -f compose/docker-compose.yml -f compose/docker-compose.dev.yml up --build
```

Open `http://localhost:3000` — same port for `/` and `/api/health`.

### Staging

| URL | Expected |
|-----|----------|
| `https://staging-app.mydomain.com/` | React login/dashboard |
| `https://staging-app.mydomain.com/api/health` | `{"status":"ok"}` |
| `https://staging-app.mydomain.com/api/webhooks/postmark` | Postmark inbound webhook |

---

## Checklist

- [ ] I understand why dev uses Vite proxy but prod uses Express static.
- [ ] I know `/api/*` is API and other paths are SPA or static files.
- [ ] I know one container exposes port 3000; Traefik handles HTTPS.
- [ ] I can explain why Better Auth likes same-origin in this setup.
- [ ] I know blank `/` with working `/api/health` means a bundle/build issue (SPA static middleware stripped at build time).

---

## Related

- [system-architecture.md](../product/system-architecture.md)
- [ghcr-dokploy-deploy.md](./ghcr-dokploy-deploy.md)
- [product/deployment.md](../product/deployment.md)
- [dokploy-seeding-and-shell.md](./dokploy-seeding-and-shell.md)
