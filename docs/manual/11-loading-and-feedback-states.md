# 11 — Loading and feedback states

## Goal

Consistent **loading**, **pending**, and **skeleton** UX across web, desktop, and mobile using shared theme tokens and the same mutation patterns everywhere.

## Stack (all client apps)

- TanStack Query for server state (`useQuery` / `useMutation`)
- React Hook Form + Zod (`@repo/schemas`) for forms
- Axios via `@repo/api` `apiClient` (when `packages/api` is present)
- **Never** `useEffect` + `useState` for server data; **`useState` is fine** for local UI state (modals, tabs, filters)

## Mutation pattern

- `isPending` from `useMutation` → disable submit + show loader on button
- `isLoading` from `useQuery` → skeleton placeholders (not full-screen spinner unless the whole screen depends on one query)
- Toast success/error via Sonner (web/desktop when mounted)

**UI copy:** Title Case for short labels (badges, buttons, card titles, filter options). Sentence case for toast body and helper text. See [`.cursor/rules/ui-copy-capitalization.mdc`](../.cursor/rules/ui-copy-capitalization.mdc). PowerSync badge labels live in `apps/web/src/hooks/use-sync-status.ts`.

### PowerSync sync badge (web)

Signal lamp and header badge on `/artisan/sync` use `useSyncStatus()`. When diagnosing stuck states, see [PowerSync troubleshooting](../deployment/powersync-troubleshooting.md#sync-badge-labels-web).

| Label                                 | Typical meaning                                            |
| ------------------------------------- | ---------------------------------------------------------- |
| **Connecting…**                       | WebSocket handshake or reconnect grace — usually transient |
| **Sync Pending**                      | Connected; initial download not finished                   |
| **Syncing** / **Syncing (N Pending)** | Active transfer or local upload queue                      |
| **Sync Unavailable**                  | Browser online but server download path failed             |
| **Offline** / **Offline (N Queued)**  | Browser reports offline                                    |
| **Online & Synced**                   | Healthy steady state                                       |

```tsx
<Button type="submit" loading={isPending} disabled={isPending || !isValid}>
  Save
</Button>
```

## Component locations

React feedback primitives live in UI packages — **not** `packages/theme`:

| Primitive            | Web / desktop                  | Mobile                                   |
| -------------------- | ------------------------------ | ---------------------------------------- |
| `Skeleton`           | `@repo/ui/components/skeleton` | `@repo/ui-mobile/components/ui/skeleton` |
| `Spinner`            | `@repo/ui/components/spinner`  | `@repo/ui-mobile/components/spinner`     |
| `Button` (`loading`) | `@repo/ui/components/button`   | `@repo/ui-mobile/components/ui/button`   |

`@repo/theme` owns muted/shimmer **tokens** only — run `theme:build` so skeleton colors stay aligned.

## Skeletons

- First paint: skeleton rows matching final layout density
- Inline pattern: one container, ternary between skeleton rows and real rows
- Avoid layout shift when data arrives (reserve min-height where practical)

## Mobile

- Prefer skeleton placeholders over blank screens on tab navigations
- Full-screen spinner only when the entire screen depends on a single query with no shell
- Screens inside safe area (except native splash) — see [09-mobile-app-scaffold.md](./09-mobile-app-scaffold.md)

## Modal / sheet vs full screen

| Scenario                                 | Web / desktop       | Mobile                                           |
| ---------------------------------------- | ------------------- | ------------------------------------------------ |
| ≤3–5 fields, simple layout               | `Dialog`            | `@repo/ui-mobile` Sheet (`@gorhom/bottom-sheet`) |
| Multi-section, many fields, deep linking | Full screen / route | Full screen / route                              |
| Confirm / delete                         | `AlertDialog`       | `AlertDialog`                                    |

Revisit when forms grow — do not default to full screen preemptively.

## Long operations

- KB ingest and similar: SSE progress UI (see [domain-driven-architecture/04-packages-ai-and-rag.md](../domain-driven-architecture/04-packages-ai-and-rag.md))
- Do not block entire app shell — scoped loading regions

## Checklist

- [ ] No clickable submit while mutation pending
- [ ] Skeletons use theme muted colors
- [ ] Error states recover without losing form input where possible
- [ ] Mobile screens wrapped in `SafeAreaView` (except splash)

## Related

- [PowerSync troubleshooting](../deployment/powersync-troubleshooting.md)
- [05-theme-and-brand.md](./05-theme-and-brand.md)
- [08-stitch-workflow.md](./08-stitch-workflow.md)
- [10-cross-platform-design.md](./10-cross-platform-design.md)
- `.cursor/rules/vite-client-ui.mdc`
- [18-web-guided-tours.md](./18-web-guided-tours.md) — wait for data before starting Joyride steps
- `.cursor/rules/mobile-ui.mdc`
