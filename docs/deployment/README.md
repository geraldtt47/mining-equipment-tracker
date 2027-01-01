# Deployment guides (ConMon)

Operational guides for local Docker infra, PowerSync, CI/CD, mobile native builds, and optional self-hosted deploy (Dokploy + GHCR). **Default workflow:** local dev — see [compose/README.md](../../compose/README.md) and root `bun dev`.

**Product deploy index (hosts, secrets, promotion):** [docs/product/deployment.md](../product/deployment.md).

Optional Dokploy/GHCR flows are for forks and production operators; you do not need them to run the app on your machine.

| Guide | Topic |
| ----- | ----- |
| [powersync-configuration.md](./powersync-configuration.md) | JWT keys, env vars, Dokploy domains |
| [powersync-troubleshooting.md](./powersync-troubleshooting.md) | Common sync errors |
| [local-docker-port-conflicts.md](./local-docker-port-conflicts.md) | Remap host ports when binds fail |
| [localstack-and-aws-local-cdk.md](./localstack-and-aws-local-cdk.md) | Opt-in LocalStack + `infra/aws-local` |
| [github-actions-cicd.md](./github-actions-cicd.md) | GitHub Actions + deploy webhooks |
| [mobile-native-builds.md](./mobile-native-builds.md) | Dev client, ngrok, physical devices |
| [single-port-api-and-spa.md](./single-port-api-and-spa.md) | One container: API + Vite SPA |
| [dokploy-production-setup.md](./dokploy-production-setup.md) | Production Dokploy layout |
| [dokploy-development-setup.md](./dokploy-development-setup.md) | Staging / dev Dokploy |
| [dokploy-seeding-and-shell.md](./dokploy-seeding-and-shell.md) | Container shell, `bun run seed` |
| [ghcr-dokploy-deploy.md](./ghcr-dokploy-deploy.md) | Pull deploy from GHCR |
| [on-call-runbook.md](./on-call-runbook.md) | Production incident checklist |
| [troubleshooting-vps-builds.md](./troubleshooting-vps-builds.md) | VPS build failures |
| [sablier-dokploy.md](./sablier-dokploy.md) | Sablier scale-to-zero on app |
| [docling-serve.md](./docling-serve.md) | Docling sidecar for RAG |

Template fork scaffolding (separate from ConMon ops): [docs/scaffold/README.md](../scaffold/README.md).