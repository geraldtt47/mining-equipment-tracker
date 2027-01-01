# 05 — Provider switches

## Definition

**Provider switches** are environment variables that select one implementation per infrastructure axis. Some switches are **exclusive** (pick one backend); others are **parallel** (multiple backends for different signal types).

## Exclusive vs parallel

| Type          | Meaning                                              | Example                                               |
| ------------- | ---------------------------------------------------- | ----------------------------------------------------- |
| **Exclusive** | One active provider; switching does not migrate data | `STORAGE_PROVIDER=minio` → `aws` requires bucket copy |
| **Parallel**  | Multiple backends for different concerns             | Sentry errors + OTel traces + Langfuse AI spans       |

## Exclusive switches

| Env                 | Package                | Values                                             | Migration note                                               |
| ------------------- | ---------------------- | -------------------------------------------------- | ------------------------------------------------------------ |
| `STORAGE_PROVIDER`  | `@repo/storage`        | `minio`, `aws`                                     | Copy objects before cutover — DB `s3://` paths 404 otherwise |
| `LOGS_PROVIDER`     | `@repo/logs`           | `sentry`, `grafana`                                | Reconfigure DSN / Loki endpoint; not both at once            |
| `PAYMENTS_PROVIDER` | `@repo/payments`       | `paystack`, `payfast`, `yoco`                      | One checkout system per deploy                               |
| `VECTOR_PROVIDER`   | `@repo/knowledge-base` | `pgvector`, …                                      | Re-index vectors when changing backend                       |
| `DATABASE_PROVIDER` | preset                 | `convex`, `postgres`, `mongodb`, `budget-monolith` | Major topology change                                        |

See [packages/storage/README.md](../packages/storage/README.md) and [packages/logs/README.md](../packages/logs/README.md) for migration checklists.

## Parallel observability stack

| Concern            | Env                                                         | Package                                          |
| ------------------ | ----------------------------------------------------------- | ------------------------------------------------ |
| Errors / logs      | `LOGS_PROVIDER`                                             | `@repo/logs`                                     |
| Facade + OTel init | —                                                           | `@repo/observability`                            |
| Distributed traces | `OBSERVABILITY_TRACES=otel` + `OTEL_EXPORTER_OTLP_ENDPOINT` | `@repo/observability`                            |
| AI telemetry       | `OBSERVABILITY_AI=langfuse` + Langfuse keys                 | `@repo/observability`                            |
| Audit events       | —                                                           | `@repo/audit` (intentional who/what/when writes) |

Example stack: Grafana Loki (logs) + SigNoz (traces) + Langfuse (Mastra spans). See [packages/observability/README.md](../packages/observability/README.md).

### ConMon (this checkout)

| Switch                                                | Typical local/prod value      | Notes                                        |
| ----------------------------------------------------- | ----------------------------- | -------------------------------------------- |
| `DATABASE_PROVIDER`                                   | `postgres` (preset `default`) | Split topology — Prisma via `@repo/database` |
| `STORAGE_PROVIDER`                                    | `minio`                       | Docker compose; uploads from `apps/api`      |
| Payments / `VECTOR_PROVIDER` / `@repo/knowledge-base` | Not in MVP                    | RAG vectors in app DB; Mastra in `apps/api`  |
| Logs / OTel / Langfuse                                | Optional                      | Enable when VPS observability is configured  |

See [compose/README.md](../../compose/README.md) and [20-conmon-reference-layout.md](./20-conmon-reference-layout.md).

## RozeBud today vs template

| Switch              | RozeBud default                                                  | Template                      |
| ------------------- | ---------------------------------------------------------------- | ----------------------------- |
| Storage             | MinIO (`STORAGE_PROVIDER=minio`)                                 | Same                          |
| Logs                | Sentry                                                           | Preset-driven                 |
| Payments            | Paystack via `@repo/payments`                                    | Preset-driven                 |
| Marketing CMS media | `@payloadcms/storage-s3` → MinIO (separate from `@repo/storage`) | When `apps/marketing` enabled |

## Checklist

- [ ] Document migration before changing exclusive providers in production
- [ ] Set distinct `OTEL_SERVICE_NAME` per app (`rozebud-web`, `rozebud-marketing`)
- [ ] Do not enable two payment providers for the same checkout flow
- [ ] Audit complements observability — not a replacement for error tracking

## Related

- [00-glossary.md](./00-glossary.md)
- [docs/manual/09-observability-vps.md](../manual/09-observability-vps.md)
- [domain-driven-architecture-full.md](../architecture/domain-driven-architecture-full.md) — observability section
