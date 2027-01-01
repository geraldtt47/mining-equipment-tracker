# 12 — Docker, Compose, and deployment index

## Definition

**Local development** defaults to Docker Compose for Postgres (+ MinIO when configured). **Production** deploy uses [docs/deployment/](../deployment/) guides (Dokploy, GitHub Actions, branch promotion).

## Simple analogy

Compose is your local mini-datacenter; Dokploy is the rented rack with the same containers.

## Template default

- `docker compose up -d` from repo root (see template-kit `docker-compose` template)
- E2E: separate logical DB — [docs/testing/e2e-test-database.md](../testing/e2e-test-database.md)
- Host port conflicts on one laptop: [local-docker-port-conflicts.md](../deployment/local-docker-port-conflicts.md) and [compose/README.md](../../compose/README.md)

### ConMon (this checkout)

Local infra via **`bun run docker:infra:up`** (see [compose/README.md](../../compose/README.md)):

| Service               | Host port   | Role              |
| --------------------- | ----------- | ----------------- |
| PostgreSQL + pgvector | **5434**    | App DB (`conmon`) |
| Mailpit               | 8025        | Dev email         |
| MinIO                 | 9000 / 9001 | Object storage    |
| PowerSync             | **8080**    | Offline sync      |

Production: [deployment.md](../product/deployment.md). Post-migrate: `docker:infra:post-migrate` when schema changes affect PowerSync.

## Deployment guides

| Guide | Topic |
| ----- | ----- |
| [deployment/README.md](../deployment/README.md) | ConMon guide index |
| [product/deployment.md](../product/deployment.md) | Hosts, secrets, promotion |
| [compose/README.md](../../compose/README.md) | Local Docker infra |
| [scaffold/README.md](../scaffold/README.md) | Template fork + branches/CI |
| [docling-serve.md](../deployment/docling-serve.md) | Docling for RAG |

## Checklist

- [ ] Staging and production use separate env on host
- [ ] Migrations run per DB (`db:migrate` vs Payload `migrate`)
- [ ] Webhook CD only after CI passes

## Related

- [13-scaffold-template-kit.md](./13-scaffold-template-kit.md)
- [06-postgres-multi-database.md](./06-postgres-multi-database.md)
