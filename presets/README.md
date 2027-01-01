# Project presets

Presets are TypeScript files under `presets/` (scaffolded per product). They drive:

- `DATABASE_PROVIDER` default
- `topology` (`split` | `budget-monolith`)
- `tenancy` (`single` | `multi` | `multi-hidden` | `invite-only`) — template only
- `billing` (`domain-payments` | `auth-paystack` | `auth-stripe`)
- `enabledApps`
- Better Auth plugin registry in `@repo/auth`

## Examples

| Preset id | Product | Topology | DB | Billing | Tenancy |
|-----------|---------|----------|-----|---------|---------|
| `trampit.sa` | Trampit (ZA) | split | convex | auth-paystack | multi |
| `trampit.west` | Trampit (US/EU) | split | convex / postgres | auth-stripe | multi |
| `jengr` | Jengr marketplace | split | convex | domain-payments | multi |
| `minimal-mvp` | Waitlist experiment | split | convex | off | single |
| `budget-monolith` | Low-budget client | budget-monolith | postgres | domain-payments | single |
| `rozebud` | RozeBud (reference) | next-monolith legacy | postgres | domain-payments | single |

Install AI context with matching flags:

```bash
bun run template:install -- --preset trampit.sa --topology split --database convex ...
```

See DDA blueprint § **Template architecture addendum** and § **Preset compatibility matrix**.
