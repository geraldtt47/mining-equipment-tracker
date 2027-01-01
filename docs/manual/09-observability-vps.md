# 09 — Observability on VPS (Dokploy)

## Stack (Startup tier)

| Layer | Tool | Host | Multi-project |
|-------|------|------|---------------|
| Errors | Sentry (cloud) or GlitchTip (self-hosted) | SaaS / VPS | Per Sentry project |
| AI traces | Langfuse | VPS (Dokploy) | Langfuse **projects** |
| Platform traces | OpenTelemetry → SigNoz | VPS (Dokploy) | SigNoz **services** |
| Logs | Loki (via SigNoz or Grafana) | VPS | Labels per service |

## Architecture

```mermaid
flowchart TB
  subgraph apps [Your products]
    A1[rozebud-api]
    A2[trampit-api]
    A3[myapp-web]
  end

  subgraph vps [VPS Dokploy]
    SigNoz[SigNoz OTLP]
    Langfuse[Langfuse]
    Glitch[GlitchTip optional]
  end

  subgraph cloud [Cloud optional]
    Sentry[Sentry]
  end

  A1 -->|OTEL_SERVICE_NAME=rozebud-api| SigNoz
  A2 -->|OTEL_SERVICE_NAME=trampit-api| SigNoz
  A3 --> Sentry
  A1 --> Langfuse
  A2 --> Langfuse
```

## SigNoz (recommended self-hosted)

Single Docker stack on Dokploy; multiple products via `service.name`:

```bash
OTEL_SERVICE_NAME=myapp-api
OTEL_EXPORTER_OTLP_ENDPOINT=https://signoz.yourdomain.com:4318
OTEL_RESOURCE_ATTRIBUTES=deployment.environment=production,product=myapp
```

### Dokploy deploy SigNoz

1. Use official [SigNoz Docker compose](https://signoz.io/docs/install/docker/)
2. Expose OTLP HTTP `:4318` internally; reverse proxy with TLS
3. Create one SigNoz account; filter by service name per product

## Langfuse (AI observability)

Self-hosted Langfuse on same VPS:

```bash
LANGFUSE_PUBLIC_KEY=pk-lf-...
LANGFUSE_SECRET_KEY=sk-lf-...
LANGFUSE_HOST=https://langfuse.yourdomain.com
```

Create **one Langfuse project per product** (RozeBud, Trampit, etc.).

Wire via `@repo/observability` / `@repo/ai` telemetry — never direct SDK calls in apps.

## Sentry

Keep cloud Sentry for error UX (releases, user feedback). One Sentry project per deployed app:

```bash
SENTRY_DSN=https://...@sentry.io/...
LOGS_PROVIDER=sentry
```

## Package: `@repo/observability` (RozeBud scaffold)

Wraps `@repo/logs` (Sentry / Grafana) and optionally starts OpenTelemetry when packages + env are present.

### Exclusive vs parallel

| Axis | Env | Rule |
|------|-----|------|
| Errors | `LOGS_PROVIDER` | **One of** `sentry` or `grafana` — not both |
| Traces | `OBSERVABILITY_TRACES=otel` | **Parallel** with errors (e.g. SigNoz) |
| AI | `OBSERVABILITY_AI=langfuse` | **Parallel** with errors + traces |

**Valid stack example:** `LOGS_PROVIDER=grafana` + Loki + `OBSERVABILITY_TRACES=otel` → SigNoz + `OBSERVABILITY_AI=langfuse`. Full examples: [packages/observability/README.md](../../packages/observability/README.md).

```bash
# Errors still via @repo/logs
LOGS_PROVIDER=sentry                 # sentry | grafana
# or
OBSERVABILITY_ERRORS=sentry

# Traces (optional peers: @opentelemetry/sdk-node, exporter, resources, semantic-conventions)
OBSERVABILITY_TRACES=otel            # otel | off (default off)
OTEL_SERVICE_NAME=rozebud-web
OTEL_EXPORTER_OTLP_ENDPOINT=https://signoz.yourdomain.com:4318

# AI (keys required; wiring into Mastra still planned)
OBSERVABILITY_AI=langfuse            # langfuse | off
LANGFUSE_PUBLIC_KEY=pk-lf-...
LANGFUSE_SECRET_KEY=sk-lf-...
LANGFUSE_HOST=https://langfuse.yourdomain.com
```

### Usage

```typescript
import {
  initObservability,
  captureException,
  observabilityConfig,
} from "@repo/observability";

// Call once at process boot (API / Next instrumentation)
await initObservability();
// Uses OTEL_SERVICE_NAME — no-op if traces=off or OTel packages missing

try {
  // ...
} catch (error) {
  captureException(error);
}
```

Companion: `@repo/audit` for intentional who/what/when records (console store by default; swap with `setAuditStore`).

## OpenTelemetry instrumentation points

| Surface | Instrument |
|---------|------------|
| `apps/api` Hono | HTTP middleware |
| Next.js / Vite | Route handlers |
| `@repo/payments` webhooks | Span per webhook |
| `@repo/ai` agents | Langfuse + OTel parent span |
| `@repo/knowledge-base` | RAG retrieve span |

## Grafana alternative

If you prefer Grafana Cloud self-managed stack:

- Tempo (traces)
- Prometheus (metrics)
- Loki (logs)

More setup than SigNoz all-in-one; better if you already run Grafana.

## Dokploy tips

- One Dokploy **project** per product (RozeBud, Trampit)
- Shared **observability** stack as separate Dokploy project on same VPS
- Internal Docker network for OTLP (no public exposure without auth)

## Audit + observability

`@repo/audit` writes who-did-what to DB. Forward critical audit events to observability:

```typescript
audit({ action: "admin.role_change", actorId, metadata });
// Optional: OTel event or Langfuse score for security review
```

## Checklist (new product)

- [ ] SigNoz receiving spans with unique `service.name`
- [ ] Langfuse project created
- [ ] Sentry DSN in Dokploy env
- [ ] Dashboards filtered by product
- [ ] Alerts on error rate (Sentry or SigNoz)
