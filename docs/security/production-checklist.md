# Production security checklist (ConMon)

Sign-off checklist for Phase 6 hardening. Review date: **2026-08-21**.

## Auth and session cookies

| Check | Status | Evidence |
|-------|--------|----------|
| Better Auth secret required in production | Pass | [`apps/api/src/lib/validate-env.ts`](../../apps/api/src/lib/validate-env.ts) — min 32 chars |
| Session via Better Auth HTTP-only cookies | Pass | [`packages/auth/src/create-auth.ts`](../../packages/auth/src/create-auth.ts) — default Better Auth session cookies |
| `appRole` / `canCreateSites` not client-writable | Pass | `input: false` on additional user fields |
| CORS limited to `CLIENT_ORIGIN` | Pass | [`apps/api/src/app.ts`](../../apps/api/src/app.ts) — `credentials: true`, single origin |
| Trusted origins whitelist | Pass | `trustedOrigins` in create-auth — web + API base URLs only |

## Upload and media

| Check | Status | Evidence |
|-------|--------|----------|
| Presign requires org membership | Pass | [`apps/api/src/routes/media.ts`](../../apps/api/src/routes/media.ts) — `requireOrgMember` |
| Inspection photos scoped to owning artisan | Pass | `inspection.artisanId !== authUser.id` → 403 |
| Submitted inspections immutable for uploads | Pass | `inspection.status === "SUBMITTED"` → 403 |
| Zod validation on presign body | Pass | `mediaPresignSchema.safeParse` |
| WebP content type on PUT presign | Pass | [`apps/api/src/lib/minio.ts`](../../apps/api/src/lib/minio.ts) — `ContentType: image/webp` |
| Presigned PUT expiry | Pass | 15 minutes (`expiresInSeconds = 15 * 60`) |
| Presigned GET for view scoped to org + role | Pass | `media.ts` view path checks `canViewSubmittedInspections` |

## PowerSync

| Check | Status | Evidence |
|-------|--------|----------|
| Upload endpoint requires session + org | Pass | [`apps/api/src/routes/powersync.ts`](../../apps/api/src/routes/powersync.ts) — `requireOrgMember` |
| JWT token endpoint requires session | Pass | `/api/powersync/token` behind auth |
| pgvector embeddings server-only | Pass | Written via `$executeRaw`; excluded from sync rules |
| Hosted `POWERSYNC_JWT_PRIVATE_KEY_B64` is stable (not ephemeral) | Ops | Empty `B64` → in-memory key that changes on API restart — [powersync-configuration.md § Ephemeral vs stable](../deployment/powersync-configuration.md#ephemeral-vs-stable-key) |
| Separate JWT PEM per environment (local / dev / prod) | Ops | Never reuse production PEM locally — [operator checklist](../deployment/powersync-configuration.md#operator-checklist) |
| PEM / `B64` not in git, MinIO, or `.env.example` | Ops | `*.pem` gitignored; store backup in password manager |
| `PS_JWKS_URI` uses Docker-internal URL, not public Traefik host | Ops | `http://app:3000/api/powersync/keys` on Dokploy — [Auth flow](../deployment/powersync-configuration.md#auth-flow) |

## RBAC on REST routes

| Route group | Middleware | Status |
|-------------|------------|--------|
| Sites / sections / cells / components | `requireAppRole` + org context | Pass |
| Assignments | Admin/Manager mutate; Artisan read scope | Pass |
| Users | Admin/Manager | Pass |
| AI settings / query | Admin/Manager; query gated by `aiEnabled` | Pass |
| Breakdown / notifications | Role checks in handlers | Pass |
| Media | Org member + purpose-specific role | Pass |

Central middleware: [`apps/api/src/lib/auth-middleware.ts`](../../apps/api/src/lib/auth-middleware.ts).

## Production startup

| Check | Status | Evidence |
|-------|--------|----------|
| Fail fast on missing `DATABASE_URL`, auth vars | Pass | `validateProductionEnv()` in [`apps/api/src/index.ts`](../../apps/api/src/index.ts) |

## Deferred (optional Phase 6 items)

| Item | Status | Evidence |
|------|--------|----------|
| Rate limit `/api/powersync/upload` | Pass | [`apps/api/src/lib/rate-limit.ts`](../../apps/api/src/lib/rate-limit.ts) — per org member, 120 / 15 min default |
| Rate limit `/api/ai/query` | Pass | Same module — 30 / hour default; `RATE_LIMIT_*` env vars |
| Storage quota warnings | Pass | [`apps/api/src/lib/storage-quota.ts`](../../apps/api/src/lib/storage-quota.ts) — startup log + admin system settings + `storageWarning` on `/api/health` |

## Sign-off

- [ ] Engineering review complete
- [ ] Development smoke test on `staging-app.mydomain.com`
- [ ] Production health on `app.mydomain.com`
