# Infra — codebase inventory

**Audience:** Developers using optional LocalStack/CDK or Playwright E2E database setup.

**Covers:** `infra/` and pointers to `e2e/` (Playwright workspace at repo root).

**Excludes:** Production Dokploy topology (see [docs/product/deployment.md](../../product/deployment.md)); MinIO/S3 product path (lives in `apps/api`).

## Related docs

- [infra/aws-local/README.md](../../../infra/aws-local/README.md)
- [docs/deployment/localstack-and-aws-local-cdk.md](../../deployment/localstack-and-aws-local-cdk.md)
- [e2e/README.md](../../../e2e/README.md)
- [docs/testing/e2e-test-database.md](../../testing/e2e-test-database.md)

## Table of contents

1. [Overview](#overview)
2. [Annotated tree](#annotated-tree)
3. [Folder guide (L0)](#folder-guide-l0)
4. [Key files (L1)](#key-files-l1)
5. [Core file guide](#core-file-guide)

## Overview

- **`infra/aws-local/`** — CDK app deploying SNS/SQS into LocalStack for demos; not used for ConMon production storage (MinIO).
- **`e2e/`** — Separate Bun workspace for Playwright; uses `conmon_test` DB on Postgres host port **5434**.
- Root commands: `bun run e2e:db:setup`, `e2e:db:reset`, `aws:local:deploy` when LocalStack enabled.

## Annotated tree

```text
infra/
└── aws-local/          # CDK + package.json for local AWS demo

e2e/                    # (repo root, not under infra/)
├── playwright.config.ts
├── scripts/            # setup-test-db, reset-test-db, powersync test pointer
└── README.md
```

## Folder guide (L0)

| Path | Purpose | Start here |
| ---- | ------- | ---------- |
| `infra/aws-local/` | LocalStack CDK stack | `README.md`, CDK entry in package |
| `e2e/` | End-to-end browser tests | `playwright.config.ts`, `README.md` |
| `e2e/scripts/` | Test DB lifecycle | `setup-test-db.ts`, `reset-test-db.ts` |

## Key files (L1)

- **`infra/aws-local/package.json`** — CDK deploy script consumed by `bun run aws:local:deploy`.
- **`e2e/playwright.config.ts`** — Base URL, global setup/teardown hooks.
- **`scripts/aws-local-cdk.ts`** (root) — Wrapper to run CDK against LocalStack when enabled in compose.

## Core file guide

**Core guide coverage: 0 files**

_last verified: 2027-01-01_