# 16 — Perceived performance and data sync

## Definition

**Template default on Postgres** is not a reactive database with WebSocket sync. UX stays snappy via **optimistic UI**, **TanStack Query**, **polling/SSE**, and **loading states** — same headless hooks whether backend is Convex or HTTP.

## Simple analogy

A news site that auto-refreshes headlines every minute feels “live” without a socket to the printing press.

## Techniques

| Technique                                 | When                                                                                                                    |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Optimistic updates                        | Mutations (votes, toggles, form submit) — revert on error                                                               |
| `isPending` + disabled submit + `Loader2` | All async actions in UI                                                                                                 |
| TanStack Query                            | `staleTime`, `placeholderData`, prefetch, `refetchOnWindowFocus`                                                        |
| `useRepositorySubscription`               | Convex live **or** HTTP poll / SSE on Postgres                                                                          |
| SSE                                       | Long jobs (KB ingest progress)                                                                                          |
| Skeletons / `LoadingWrapper`              | List/card/button loading — [docs/manual/11-loading-and-feedback-states.md](../manual/11-loading-and-feedback-states.md) |

## Explicit non-goal

App-wide **live database** sync on Postgres without:

- Convex (`DATABASE_PROVIDER=convex`), or
- A dedicated realtime product (Ably, Pusher, etc.) you add deliberately

Document the chosen strategy per feature in product `DESIGN.md` or plans.

## ConMon (this checkout) — PowerSync offline-first

ConMon’s primary sync model is **not** app-wide live Postgres over WebSockets. Field tablets use **PowerSync Web SDK** (`@powersync/web`) with a local SQLite mirror; **`vite-plugin-pwa`** caches the shell when offline.

| Layer          | Role                                                                                  |
| -------------- | ------------------------------------------------------------------------------------- |
| Read path      | TanStack Table and screens over PowerSync SQLite queries in `apps/web`                |
| Write path     | Local queue → upload mutations through **`apps/api` (Express)** when online           |
| Online refresh | `@repo/domain-*/api` hooks + `@repo/shared/http` for auth, admin, and non-synced APIs |
| Domain ports   | `./offline` modules + `@repo/shared/local-db` where shared offline contracts apply    |

Product offline behavior: [system-architecture.md](../product/system-architecture.md). Tier rules: [ARCHITECTURE.md](../../ARCHITECTURE.md).

Still apply template UX tactics (skeletons, pending buttons, optimistic UI) on top of PowerSync — especially for mutations that flush to the API.

## Template — dual transport headless contract

Template forks may use `@repo/database/headless` dual transport (Convex vs HTTP) — see [domain-driven-architecture-full.md](../architecture/domain-driven-architecture-full.md) § Data headless layer. **Not** the ConMon default.

## Checklist

- [ ] Lists show skeletons, not blank screens
- [ ] Buttons disable during mutation
- [ ] KB/admin long tasks use SSE or progress UI
- [ ] Polling intervals documented if used (avoid hammering API)

## Related

- [04-packages-ai-and-rag.md](./04-packages-ai-and-rag.md) — SSE ingest
- [11-testing-pyramid.md](./11-testing-pyramid.md)
- [docs/manual/11-loading-and-feedback-states.md](../manual/11-loading-and-feedback-states.md)
