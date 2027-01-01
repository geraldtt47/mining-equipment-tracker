# 10 — Observability and audit

## Definition

**Observability** covers errors, logs, traces, and AI telemetry. **Audit** is intentional who/what/when writes via `@repo/audit`. Apps import `@repo/observability` facade — not raw Sentry/Langfuse SDKs in app code.

## Exclusive vs parallel

| Category      | Examples                                                 | Rule                          |
| ------------- | -------------------------------------------------------- | ----------------------------- |
| **Exclusive** | `LOGS_PROVIDER` (sentry \| grafana)                      | One error backend at a time   |
| **Parallel**  | `OBSERVABILITY_TRACES=otel`, `OBSERVABILITY_AI=langfuse` | Stack on top of logs provider |

See [05-provider-switches.md](./05-provider-switches.md).

## Package roles

| Package               | Role                                  |
| --------------------- | ------------------------------------- |
| `@repo/logs`          | `LOGS_PROVIDER` switch                |
| `@repo/observability` | Facade + `initObservability()` (OTel) |
| `@repo/audit`         | Structured audit writes               |

Mastra spans: `OBSERVABILITY_AI=langfuse` + keys; distinct `OTEL_SERVICE_NAME` per deployable.

## Template default

Call `initLogs()` / `initObservability()` from `instrumentation.ts` in each Next/Hono app.

### ConMon (this checkout)

| Surface              | Guidance                                                                                               |
| -------------------- | ------------------------------------------------------------------------------------------------------ |
| `apps/api` (Express) | Central place for server logs, pg-boss workers, Mastra/Langfuse when `OBSERVABILITY_AI=langfuse`       |
| `apps/web` (Vite)    | Client error reporting only if wired via `@repo/observability` / Sentry — no Next `instrumentation.ts` |
| `@repo/audit`        | Use when product requires explicit audit writes (admin actions)                                        |

Template rows above about **Next/Hono** do not apply to ConMon’s Express + Vite split. Provider matrix: [05-provider-switches.md](./05-provider-switches.md) (ConMon subsection).

## Checklist

- [ ] Never send `captureException` to two log backends simultaneously
- [ ] VPS self-hosted stack documented in operator manual
- [ ] Forward critical audit events to observability when needed

## Related

- [docs/manual/09-observability-vps.md](../manual/09-observability-vps.md)
- [packages/observability/README.md](../packages/observability/README.md)
