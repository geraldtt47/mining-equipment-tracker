# {{PROJECT_NAME}} — implementation plan

Master **phase checklist** for this product. Deep dives live in [plans/](../plans/) per feature.

**Database:** `{{DATABASE_PROVIDER}}` · **Topology:** `{{TOPOLOGY}}`

## Provider-specific phases

| Phase block | Postgres + split API | Convex MVP |
|-------------|----------------------|------------|
| `apps/api` + Hono routes | Include | Skip (use `convex/`) |
| Docker `compose/` + Dokploy | Include when shipping VPS | Optional / different hosting |
| Prisma migrations | Include | N/A |
| Convex schema & functions | N/A | Include |
| Playwright E2E vs `*_test` DB | Include when postgres | Adjust to Convex test strategy |

---

## Progress summary

| Phase | Focus | Status | Notes |
|-------|--------|--------|-------|
| **0** | Scaffold, preset, theme, i18n stubs | Planned | `template:install`, `theme:build` |
| **1** | Auth + first vertical slice | Planned | |
| **2** | Core domain + API/Convex | Planned | |
| **3** | Web dashboard polish | Planned | |
| **4** | Mobile shell + API | Planned | |
| **5** | Desktop (Tauri) | Planned | Reuse web |
| **6** | Deploy staging/production | Planned | See `docs/scaffold/` |
| **7** | Hardening & launch | Planned | |

Update status: **Planned** → **In progress** → **Complete**.

---

## Phase 0 — Foundation

- [ ] `bun install`, preset env, `CONTEXT.md` reviewed
- [ ] `@repo/theme` built; [stitch/mobile/DESIGN.md](../../stitch/mobile/DESIGN.md) token tables synced; [docs/DESIGN.md](../../docs/DESIGN.md) hub preset/ID current
- [ ] `@repo/i18n` keys for first screens (`en` + target locales)
- [ ] `docs/product/*` filled (this file + scope, flows, stack)
- [ ] `plans/README.md` lists active epics

---

## Phase 1 — Auth & skeleton

- [ ] Better Auth mounted per preset
- [ ] Protected dashboard route(s)
- [ ] Health check for deploy (`/api/health` or equivalent)

---

## Phase 2 — Core backend

_Postgres:_

- [ ] `apps/api` routes + `@{{PRODUCT_PACKAGE}}` headless
- [ ] Prisma schema migrated; seed script

_Convex:_

- [ ] `convex/` schema, auth helpers, first mutations/queries
- [ ] Clients use generated API only (no DB in apps)

---

## Phase 3 — Web

- [ ] Primary user flows in [project-user-flows.md](./project-user-flows.md) **Shipped**
- [ ] Storybook for shared UI (when `@repo/ui` used)

---

## Phase 4 — Mobile

- [ ] Expo auth + API/Convex client
- [ ] `messages/*/mobile.json` for tab/screen copy
- [ ] Maestro smoke flow (optional)

---

## Phase 5 — Desktop

- [ ] Tauri wraps dashboard or web build
- [ ] Same tokens/theme as web

---

## Phase 6 — Deploy

- [ ] GitHub: `development`, `staging`, `main` + CI
- [ ] Dokploy staging + production (when using `compose/`)
- [ ] Env vars documented in `compose/.env.example`

---

## Phase 7 — Launch

- [ ] Security review on auth + API
- [ ] E2E on staging
- [ ] Runbook for on-call (deployment lessons)

---

## Feature epics (`plans/`)

| Epic | Folder | Status |
|------|--------|--------|
| _Example_ | `plans/<feature>/` | Planned |

Copy structure from [plans/_feature-template/](../plans/_feature-template/README.md).

## Related

- [project-scope.md](./project-scope.md)
- [domain-driven-architecture/README.md](../../../docs/domain-driven-architecture/README.md)
- [docs/scaffold/template-repository-and-new-monorepo.md](../../docs/scaffold/template-repository-and-new-monorepo.md)
