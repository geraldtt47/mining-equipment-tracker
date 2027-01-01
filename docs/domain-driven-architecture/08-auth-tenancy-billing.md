# 08 — Auth, tenancy, and billing

## Definition

**Auth** is configured only in `@repo/auth` (presets + env). Apps mount HTTP routes. **Tenancy** and **billing plugin** choices are template presets; RozeBud uses a simplified production preset.

## Simple analogy

One locksmith (`@repo/auth`) cuts keys; each building (app) installs the same lock hardware at its front door (HTTP mount).

## Auth HTTP mount by topology

| Topology        | Mount                                          | `BETTER_AUTH_URL`     |
| --------------- | ---------------------------------------------- | --------------------- |
| Convex MVP      | `convex/http.ts` + adapter                     | Convex deployment URL |
| Postgres split  | `apps/api` `/api/auth/*` (Hono **or Express**) | API origin            |
| Budget monolith | `apps/marketing` or `apps/web` `/api/auth/*`   | That app’s origin     |

Client: `@repo/auth/client` + `@repo/auth/headless` → preset public URL.

## Tenancy (template)

| Mode           | Behavior                               |
| -------------- | -------------------------------------- |
| `single`       | No org plugin; user-scoped data        |
| `multi`        | Org plugin + switcher + invites        |
| `multi-hidden` | Org model on; single visible workspace |
| `invite-only`  | Signup off + invitations               |

RozeBud: single-tenant platform roles — org plugin off.

### ConMon (this checkout)

| Topic     | Value                                                                             |
| --------- | --------------------------------------------------------------------------------- |
| API mount | **`apps/api` (Express)** — Better Auth handler on `/api/auth/*`                   |
| Plugins   | Email/password + **organization** + **admin** (`@repo/auth`)                      |
| Tenancy   | Single product org model — org plugin **on** (not RozeBud “org off”)              |
| Client    | `apps/web` uses Better Auth client against API origin; no auth routes in Vite app |
| Billing   | Not in MVP — no checkout plugin wired                                             |

Details: [ARCHITECTURE.md](../../ARCHITECTURE.md) · [20-conmon-reference-layout.md](./20-conmon-reference-layout.md)

## Billing tracks

| Track                                  | Owner                              | Rule                                   |
| -------------------------------------- | ---------------------------------- | -------------------------------------- |
| **domain-payments** (template default) | `@repo/payments`                   | Paystack / PayFast / Yoco              |
| **auth-integrated**                    | Better Auth Paystack/Stripe plugin | **One** auth billing plugin per deploy |
| **RozeBud production**                 | `@repo/payments` only              | No `better-auth-paystack` in prod      |

Do not run auth Paystack plugin and `@repo/payments` for the same checkout flows.

## Checklist

- [ ] Auth plugins defined in `@repo/auth` preset, not inline in apps
- [ ] One checkout system per deployment
- [ ] AI credits / metering in `@repo/payments` layer when needed

## Related

- [docs/manual/04-auth-presets.md](../manual/04-auth-presets.md)
- [05-provider-switches.md](./05-provider-switches.md)
- [14-rozebud-divergences.md](./14-rozebud-divergences.md)
