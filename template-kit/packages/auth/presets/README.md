# Auth presets (template)

Presets drive `@repo/auth` plugin registry and **where HTTP is mounted** per topology.

Implementation: `packages/auth/src/presets/index.ts` + `packages/auth/src/plugins/registry.ts`

| Preset | Billing | Auth mount | Plugins |
|--------|---------|------------|---------|
| `rozebud` | domain-payments | `apps/web` | emailAndPassword |
| `trampit.sa` | auth-paystack | `apps/api` or Convex HTTP | + organization, betterInvite, paystack |
| `trampit.west` | auth-stripe | `apps/api` | + organization, betterInvite, stripe |

Set active preset: `AUTH_PRESET=rozebud` (default)

Community plugins require optional packages:
- `@alexasomba/better-auth-paystack` (auth-paystack)
- `@better-auth/stripe` (auth-stripe)
- `better-invite` (multi-tenancy)

See `docs/manual/04-auth-presets.md`.
