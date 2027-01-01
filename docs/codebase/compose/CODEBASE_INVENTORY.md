# Compose — codebase inventory

**Audience:** Developers running local infra or editing Dokploy/production Compose overlays.

**Covers:** `compose/` Docker Compose files and how they relate to host ports and deploy.

**Excludes:** Application Dockerfiles (under `apps/` or devops docs), full PowerSync PEM guide (link only).

## Related docs

- [compose/README.md](../../../compose/README.md) — operator quick start and port table
- [docs/deployment/powersync-configuration.md](../../deployment/powersync-configuration.md)
- [docs/deployment/ghcr-dokploy-deploy.md](../../deployment/ghcr-dokploy-deploy.md)
- [.cursor/rules/docker-local-dev.mdc](../../../.cursor/rules/docker-local-dev.mdc)

## Table of contents

1. [Overview](#overview)
2. [Annotated tree](#annotated-tree)
3. [Folder guide (L0)](#folder-guide-l0)
4. [Key files (L1)](#key-files-l1)
5. [Core file guide](#core-file-guide)

## Overview

- Local dev: Postgres (pgvector), Mailpit, MinIO, PowerSync; apps run on host via `bun dev`.
- Host Postgres defaults to **5434** to avoid clashing with a local PostgreSQL on 5432.
- Production/staging overlays use GHCR images and Traefik labels (Sablier on app services).
- Optional LocalStack when `LOCALSTACK_ENABLED=true` (see [infra/CODEBASE_INVENTORY.md](../infra/CODEBASE_INVENTORY.md)).

## Annotated tree

```text
compose/
├── docker-compose.yml              # Base stack
├── docker-compose.local.yml        # Published host ports (dev)
├── docker-compose.development.yml  # Dokploy development overlay
├── docker-compose.prod.yml         # Dokploy production overlay
├── .env.example                    # Compose env template
└── README.md                       # Human runbook
```

## Folder guide (L0)

| Path | Purpose | Start here |
| ---- | ------- | ---------- |
| `docker-compose.yml` | Core services (db, powersync, init jobs) | Service definitions at top of file |
| `docker-compose.local.yml` | Dev port publishing + Mailpit/MinIO | Port mappings section |
| `docker-compose.prod.yml` | Production images + Traefik | `image:` and labels |
| `docker-compose.development.yml` | Non-prod Dokploy stack | Same pattern as prod |
| `.env.example` | Vars for `docker compose --env-file` | Copy to root `.env` per README |

## Key files (L1)

- **`docker-compose.local.yml`** — Defines **5434:5432** for Postgres, PowerSync **8080**, MinIO **9000/9001**, Mailpit **8025**.
- **`docker-compose.prod.yml`** — GHCR pull deploy; Sablier idle scaling on app (and `api` when split).
- **Root scripts** — `bun run docker:infra:up|down|verify` invoke compose with project name `asset-conmon-tracker`.

## Core file guide

**Core guide coverage: 0 files** (operational Compose; behavior changes are usually env + service blocks at L1).

_last verified: 2027-01-01_