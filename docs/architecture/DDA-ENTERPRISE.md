# DDA Enterprise Blueprint (Additive)

Opt-in capabilities enabled via preset flags when products gain traction. **Same codebase** as Startup — no rewrite.

Registry: [CAPABILITIES.md](./CAPABILITIES.md)

## When to enable

| Signal | Enable |
|--------|--------|
| B2B sales / SOC2 questions | audit, compliance |
| 3+ side effects per user action | event bus |
| Approval chains requested | workflow engine |
| Full-text search core to UX | search platform |
| Multi-team plugins | plugin system |

## Capability catalog

### Tier 2 — Growth (enable early when needed)

| Module | Package | Purpose |
|--------|---------|---------|
| Event bus | `packages/events` | `publish(DomainEvent)` decoupling |
| Search | `packages/search` | Meilisearch / Elastic / Algolia switch |
| Queue abstraction | `packages/queue` | BullMQ / pg-boss / Inngest |
| Authorization | `packages/authorization` | RBAC / ABAC beyond auth |
| SDK generator | `packages/sdk` | OpenAPI → client SDKs |

### Tier 3 — Enterprise

| Module | Package | Purpose |
|--------|---------|---------|
| Workflow engine | `packages/workflow` | Approval chains |
| Policy engine | `packages/policies` | Business rules outside code |
| Compliance | `packages/compliance` | GDPR / POPIA tooling |
| Secrets | `packages/config/secrets` | Vault / Doppler / Infisical |
| Plugin system | `plugins/*` | CRM, ERP modules without core edits |
| Module registry | `modules.json` | VS Code-style discovery |
| Multi-region | preset `region` | Payments, tax, storage per region |
| API gateway | `apps/gateway` | REST / GraphQL / gRPC unified |
| Infra package | `packages/infra` | Terraform / Helm templates |
| IDP | `packages/dx` | Generators, changesets, ADRs |

## Event-driven architecture (highest impact)

```text
packages/events/
  event-bus/
  domain-events/
  handlers/
```

```typescript
// Instead of chaining in one function:
await publish({ type: "UserRegistered", userId });
// Handlers: email, billing customer, audit, AI onboarding
```

## Audit framework

`packages/audit` — login history, record changes, admin actions, IP/device.

Startup tier includes **minimal audit**; Enterprise adds retention export and compliance reports.

## Workflow engine

Generic approval chains — distinct from **product workflows** (e.g. RozeBud `ProjectWorkflow` in product-core).

## Do not preemptively build

Solo / MVP: document in CAPABILITIES.md, scaffold interface only. Implement when a paying customer or second product requires it.

## Observability (Startup already includes base)

Enterprise adds: unified OTel across all services, SLO dashboards, audit → SIEM forward.

## Migration path

```bash
bun run scaffold:capability --enable events,audit
# Adds package stubs + preset flags + docs
```

## Related

- [DDA-STARTUP.md](./DDA-STARTUP.md)
- [manual/09-observability-vps.md](../manual/09-observability-vps.md)
