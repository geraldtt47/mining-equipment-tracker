# Platform Capabilities Registry

Single source of truth for Startup vs Enterprise modules. Update when adding packages.

**Legend**: `implemented` | `scaffold` | `planned` | `preset-flag`

## Tier 0 — Core (always in template)

| ID | Package / App | Purpose | Status |
|----|---------------|---------|--------|
| auth | `@repo/auth` | Better Auth presets + plugin registry | implemented |
| payments | `@repo/payments` | Paystack/PayFast/Yoco | implemented |
| database | `@repo/database` | Ports + headless hooks | implemented |
| theme | `@repo/theme` | Design tokens (8 ShadCN presets) + `theme:set` | implemented |
| ui | `@repo/ui` | Shadcn primitives | implemented |
| ui-mobile | `@repo/ui-mobile` | RN Reusables + Uniwind | implemented |
| api | `@repo/api` | HTTP client contract | implemented |
| mail | `@repo/mail` | Email providers | implemented |
| notifications | `@repo/notifications` | In-app alerts | implemented |
| storage | `@repo/storage` | MinIO / S3 | implemented |
| state | `@repo/state` | Zustand stores | implemented |
| utils | `@repo/utils` | Pure helpers | implemented |
| logs | `@repo/logs` | Error/log provider switch (sentry, grafana) | implemented |

## Tier 1 — Growth (Startup default target)

| ID | Package / App | Purpose | Preset flag | Status |
|----|---------------|---------|-------------|--------|
| marketing | `apps/marketing` | Next.js 15 + Payload CMS v3 (blog, shop) | `--apps marketing` | planned |
| audit | `@repo/audit` | Who did what when | `--enable audit` | scaffold |
| observability | `@repo/observability` | OTel init + re-exports `@repo/logs` | always (lite) | scaffold |
| storybook | `apps/storybook` | Web UI catalog (`@repo/storybook`) | `--apps storybook` | implemented |
| storybook-native | `apps/storybook-native` | Expo catalog for `@repo/ui-mobile` | `--apps storybook-native` | implemented |
| maestro | `apps/mobile/maestro` | Mobile E2E YAML flows | — | scaffold |
| flags | `@repo/flags` | GrowthBook switch | `--enable flags` | planned |
| ai | `@repo/ai` | Mastra / agents | `--enable ai` | scaffold |
| document-extraction | `@repo/document-extraction` | PDF pipeline | golden | implemented |
| projections | `@repo/projections` | SaaS modeling | golden | implemented |
| knowledge-base | `@repo/knowledge-base` | RAG ingest | golden | implemented |
| feedback | `@repo/feedback` | Feature board | `--enable feedback` | planned |

Marketing implementation plan: [plans/marketing-payload/](../../plans/marketing-payload/).

## Tier 2 — Golden / optional

| ID | Package | Purpose | Status |
|----|---------|---------|--------|
| i18n | `@repo/i18n` | Localization | implemented (RozeBud) |
| http-client | `@repo/http-client` | Axios factories | planned |

## Tier 3 — Enterprise (opt-in)

| ID | Package | Purpose | Preset flag | Status |
|----|---------|---------|-------------|--------|
| events | `@repo/events` | Event bus | `--tier enterprise --enable events` | planned |
| search | `@repo/search` | Full-text search | `--enable search` | planned |
| queue | `@repo/queue` | Job abstraction | `--enable queue` | partial (pg-boss in KB) |
| authorization | `@repo/authorization` | RBAC/ABAC | `--enable authorization` | planned |
| workflow | `@repo/workflow` | Approval chains | `--enable workflow` | planned |
| policies | `@repo/policies` | Policy engine | `--enable policies` | planned |
| compliance | `@repo/compliance` | GDPR/POPIA | `--enable compliance` | planned |
| sdk | `@repo/sdk` | OpenAPI SDK gen | `--enable sdk` | planned |
| plugins | `plugins/*` | Plugin system | `--enable plugins` | planned |
| infra | `@repo/infra` | Terraform/Helm | `--enable infra` | planned |
| gateway | `apps/gateway` | API gateway | `--enable gateway` | planned |

## Billing tracks

| Preset `billing` | Packages active | Notes |
|------------------|-------------------|-------|
| `domain-payments` | `@repo/payments` | **Default** — switch `PAYMENTS_PROVIDER` |
| `auth-paystack` | `@repo/auth` + community plugin | ZA org products (optional peer) |
| `auth-stripe` | `@repo/auth` + official Stripe | US/EU (optional peer) |
| `off` | none | Waitlist MVP |

**Never** run auth billing plugin and `@repo/payments` checkout for the same flows.

## Auth plugins registry

| Plugin key | billing track | tenancy |
|------------|---------------|---------|
| emailAndPassword | any | any |
| organization | any | multi* |
| betterInvite | any | multi |
| paystack | auth-paystack | any |
| stripe | auth-stripe | any |
| twoFactor, passkey | any | any |

Built-in presets in RozeBud: `rozebud`, `trampit.sa`, `trampit.west`. Select with `AUTH_PRESET=<id>`.

## Observability providers

| Provider | Env | Tier | Switch type |
|----------|-----|------|-------------|
| sentry | `LOGS_PROVIDER=sentry` or `OBSERVABILITY_ERRORS=sentry` | 1 | **Exclusive** (errors) |
| grafana | `LOGS_PROVIDER=grafana` | 1 | **Exclusive** (errors) — not simultaneous with Sentry |
| otel | `OBSERVABILITY_TRACES=otel` + `OTEL_EXPORTER_OTLP_ENDPOINT` | 1 | **Parallel** (traces, e.g. SigNoz) |
| langfuse | `OBSERVABILITY_AI=langfuse` + Langfuse keys | 1 | **Parallel** (AI telemetry) |

**Example stack:** Grafana Loki (`LOGS_PROVIDER=grafana`) + SigNoz (`OBSERVABILITY_TRACES=otel`) + Langfuse (`OBSERVABILITY_AI=langfuse`). See [packages/observability/README.md](../../packages/observability/README.md).

**Storage:** `STORAGE_PROVIDER` is exclusive — [migrate buckets](../../packages/storage/README.md#provider-migration-minio--aws-s3) before MinIO → S3 cutover.

## Theme presets

| Preset | Shadcn create name |
|--------|-------------------|
| vega | Vega (ConMon default) |
| lyra | Lyra |
| nova | Nova |
| maia | Maia |
| mira | Mira |
| luma | Luma |
| sera | Sera |
| rhea | Rhea |

```bash
# From RozeBud / template monorepo root
bun run theme:set -- lyra
bun run theme:set -- nova
bun run theme:build
```

Generated outputs live in `packages/theme/dist/` (gitignored).

## RozeBud vs template

| Capability | RozeBud | Template default |
|------------|---------|------------------|
| Topology | next-monolith (`apps/web`) | split (target) |
| Billing | domain-payments | domain-payments |
| Auth presets | `createAuthFromPreset` + registry | same |
| Audit | scaffold (`@repo/audit`) | scaffold |
| Observability | scaffold (`@repo/observability`) | scaffold |
| Theme CLI | implemented | implemented |
| Storybook web | scaffold (`apps/storybook`) | scaffold |
| Storybook native | stub (needs `@repo/ui-mobile`) | stub |
| Maestro | sample flows | sample flows |
| Org plugin | off (`rozebud` preset) | preset-driven |

## Changelog

| Date | Change |
|------|--------|
| 2026-07-18 | Initial registry from product-architecture plan |
| 2026-07-20 | RozeBud dogfood: auth registry, theme CLI, audit/observability scaffolds, Storybook + Maestro |
| 2026-07-22 | `apps/marketing` Payload CMS v3 plan; observability provider table aligned with DDA |
