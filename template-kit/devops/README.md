# Devops templates

Templates installed by `template:install` into the **target repo root**.

| Template | Output | When |
|----------|--------|------|
| `docker/docker-compose.template.yml` | `docker-compose.yml` | `DATABASE_PROVIDER=postgres` local dev |
| `docker/docker-compose.docling.template.yml` | opt-in Docling Serve | Manual / Dokploy when `DOCUMENT_EXTRACTION_PROVIDER=docling` |
| `docker/init.sql.template` | `init.sql` | Postgres + pgvector on dev DB |
| `docker/init-test-db.sh.template` | `init-test-db.sh` | Creates `{{POSTGRES_TEST_DB}}` on first init |
| `docker/Dockerfile.api.template` | `apps/api/Dockerfile` | `--apps` includes `api` |
| `github-workflows/ci-cd.template.yml` | `.github/workflows/ci-cd.yml` | Always (unless `--skip-devops`) |

## RozeBud maintainer: adding new workflows

When you add workflows to RozeBud (deploy, Docker publish, security scan):

1. Land the real file under `.github/workflows/` in RozeBud.
2. Generalize placeholders (`{{PROJECT_SLUG}}`, `{{CI_BRANCHES_YAML}}`, app matrix).
3. Save as `template-kit/devops/github-workflows/<name>.template.yml`.
4. Register in [MANIFEST.json](../MANIFEST.json) and [docs/template-kit.md](../../docs/template-kit.md).
5. Extend `install-kit.ts` to copy optional workflows (or document manual copy).

Same pattern for:

- `Dockerfile` per app (`apps/dashboard`, `apps/marketing`)
- `docker-compose.override.yml` for MinIO, Redis, etc.
- Opt-in Docling Serve: copy/run [`docker/docker-compose.docling.template.yml`](./docker/docker-compose.docling.template.yml) when using `@repo/document-extraction` with `DOCUMENT_EXTRACTION_PROVIDER=docling` (see [docs/deployment/docling-serve.md](../../docs/deployment/docling-serve.md))
- `.dockerignore` at monorepo root

## Placeholders

| Token | Set by installer |
|-------|------------------|
| `{{PROJECT_NAME}}` | `--name` |
| `{{PROJECT_SLUG}}` | `--slug` |
| `{{POSTGRES_DB}}` | `--postgres-db` or `{slug}_db` |
| `{{POSTGRES_TEST_DB}}` | `{postgres_db}` with `_db` → `_test` |
| `init.sql` / `init-test-db.sh` | Postgres pgvector + test DB on first volume init |
| `{{CI_BRANCHES_YAML}}` | `--ci-branches` → YAML array |
| `{{BUN_VERSION}}` | `1.2.0` (bump in install-kit when RozeBud upgrades) |
| `{{INTEGRATION_STEPS}}` | Per `--apps` build smoke steps |
| `{{E2E_CI_JOB}}` | Playwright job when `--database postgres` (gated by `vars.E2E_ENABLED`) |
