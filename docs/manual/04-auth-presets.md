# 04 — Auth Presets & Billing Tracks

## Rule: configuration lives in `@repo/auth` only

Apps mount HTTP routes. They do **not** define Better Auth plugins inline.

## Two billing tracks (never mix for same checkout)

```mermaid
flowchart TB
  subgraph trackA ["Track A: domain-payments DEFAULT"]
    AuthA["@repo/auth identity"]
    PayA["@repo/payments"]
    PayA --> Paystack
    PayA --> PayFast
    PayA --> Yoco
  end

  subgraph trackB ["Track B: auth-integrated PRESET"]
    AuthB["@repo/auth + billing plugin"]
    AuthB --> StripePlugin["Better Auth Stripe official"]
    AuthB --> PaystackPlugin["better-auth-paystack community"]
  end

  trackA -.->|"NEVER same checkout"| trackB
```

| Concern | Track A: `domain-payments` | Track B: `auth-paystack` / `auth-stripe` |
|---------|---------------------------|------------------------------------------|
| Owner | `@repo/payments` | Better Auth plugin on `@repo/auth` |
| ZA gateways | Paystack, PayFast, Yoco via `PAYMENTS_PROVIDER` | Paystack via `@alexasomba/better-auth-paystack` |
| International | Same package; env per deploy | Stripe via official Better Auth plugin |
| RozeBud | **Uses this** | Not used |
| Switch gateway | `PAYMENTS_PROVIDER=payfast` | Change preset + redeploy |
| AI credits / quotas | `@repo/payments` | Still `@repo/payments` for metering |

**Better Auth does not include Paystack, PayFast, or Yoco natively.**

## Auth plugins matrix

| Plugin | Source | Startup default | Enable via |
|--------|--------|-----------------|------------|
| emailAndPassword | Better Auth core | On | Always |
| OAuth (Google, GitHub) | Better Auth core | Off | Env keys + preset `socialProviders` |
| twoFactor | Better Auth official | Off | `auth.plugins` includes `twoFactor` |
| passkey | Better Auth official | Off | preset + WebAuthn config |
| organization | Better Auth official | Off | `tenancy: multi` |
| stripe | Better Auth official | Off | `billing: auth-stripe` |
| paystack | Community `@alexasomba/better-auth-paystack` | Off | `billing: auth-paystack` |
| better-invite | Community | Off | `tenancy: multi` + organization |
| admin | Better Auth official | Off | preset flag |
| captcha / HIBP | Better Auth / plugins | Off | env keys set |

## Tenancy modes (template only — not RozeBud)

| Mode | Behavior |
|------|----------|
| `single` | No org plugin; user-scoped data |
| `multi` | Organization + invites (`better-invite`) |
| `multi-hidden` | Org model on; UI hidden |
| `invite-only` | `enableSignup: false` + invitations |

## How it works in RozeBud (implemented)

`packages/auth` builds Better Auth from a **preset + plugin registry**:

| File | Role |
|------|------|
| `src/presets/index.ts` | Built-in presets: `rozebud`, `trampit.sa`, `trampit.west` |
| `src/presets/types.ts` | Preset / plugin key types |
| `src/plugins/registry.ts` | Resolves `plugins: [...]` (core + optional community) |
| `src/server/create-auth.ts` | `createAuthFromPreset()` → `betterAuth({...})` |
| `src/server/index.ts` | Default export uses `AUTH_PRESET` (default `rozebud`) |

```bash
# Switch preset at runtime (env)
AUTH_PRESET=rozebud
AUTH_PRESET=trampit.sa      # needs @alexasomba/better-auth-paystack + PAYSTACK_SECRET_KEY
AUTH_PRESET=trampit.west    # needs @better-auth/stripe + STRIPE_SECRET_KEY
```

```typescript
import { createAuthFromPreset, registerAuthPreset } from "@repo/auth";

// Custom product preset
registerAuthPreset({
  id: "myapp",
  topology: "next-monolith",
  databaseProvider: "postgres",
  billing: "domain-payments",
  tenancy: "single",
  enabledApps: ["web"],
  auth: {
    basePath: "/api/auth",
    plugins: ["emailAndPassword"],
    publicAuthUrlEnv: "BETTER_AUTH_URL",
  },
});

const auth = await createAuthFromPreset({ presetId: "myapp" });
```

Community packages are **optional peers**. Missing installs log a warning and skip that plugin — they do not crash boot.

## Scaffold examples (target CLI + Track A switch)

```bash
# Target CLI (when scaffold:preset ships)
bun run scaffold:preset --name myapp --billing domain-payments --region za

# Switch ZA gateway today (Track A — no auth plugin change)
PAYMENTS_PROVIDER=payfast bun run web:dev
PAYMENTS_PROVIDER=yoco bun run web:dev

# Track B presets already defined in packages/auth (install optional peers first)
AUTH_PRESET=trampit.sa bun run web:dev
AUTH_PRESET=trampit.west bun run web:dev
```

## Environment variables (common)

| Variable | Purpose |
|----------|---------|
| `AUTH_PRESET` | Preset id (`rozebud` default) |
| `BETTER_AUTH_SECRET` | Session signing |
| `BETTER_AUTH_URL` | Public origin for auth cookies |
| `PAYMENTS_PROVIDER` | `paystack` \| `payfast` \| `yoco` (Track A) |
| `PAYSTACK_SECRET_KEY` | Paystack API (Track A or B) |
| `GOOGLE_CLIENT_ID` / `SECRET` | OAuth when enabled |
| `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` | Track B auth-stripe |

## Auth HTTP mount by topology

| Topology | Mount location | `BETTER_AUTH_URL` |
|----------|----------------|-------------------|
| Convex MVP | `convex/http.ts` | Convex site URL |
| Postgres split | `apps/api` `/auth/*` | API origin |
| Budget monolith | `apps/marketing` `/api/auth/*` | Marketing origin |
| RozeBud legacy | `apps/web` `/api/auth/*` | Web origin |

## Preset file shape

```typescript
// presets/myapp.ts
export const preset = {
  id: "myapp",
  topology: "split",
  databaseProvider: "convex",
  billing: "domain-payments", // or auth-paystack | auth-stripe | off
  tenancy: "single",
  enabledApps: ["dashboard", "marketing", "mobile"],
  auth: {
    basePath: "/api/auth",
    plugins: ["emailAndPassword"], // extend per matrix above
    publicAuthUrlEnv: "BETTER_AUTH_URL",
  },
} as const;
```

## RozeBud vs template

| | RozeBud | Template default |
|---|---------|------------------|
| Billing | `domain-payments` (`rozebud` preset) | `domain-payments` |
| Tenancy | `single` | configurable |
| Auth plugins | Preset registry (rozebud = email/password) | Same registry |
| Org / better-invite | Off unless `AUTH_PRESET=trampit.*` | On when `tenancy: multi` |

## Client usage (all apps)

```typescript
import { createAuthClient } from "@repo/auth/client";

export const authClient = createAuthClient({
  baseURL: process.env.EXPO_PUBLIC_AUTH_URL, // mobile
});
```

Headless hooks: `@repo/auth/headless` (when exported).
