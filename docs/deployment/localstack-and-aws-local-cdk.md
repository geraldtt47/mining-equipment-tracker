# LocalStack and local AWS CDK

## Goal

Run **optional** emulated AWS on your laptop alongside the default ConMon stack (Postgres, Mailpit, MinIO, PowerSync), and deploy a small **CDK** messaging demo (SNS → SQS) into LocalStack without touching production or MinIO-backed inspection storage.

## Who this is for

- You want a **one-command** local infra story plus a CDK portfolio piece
- You are **not** replacing MinIO for ConMon media (that stays `MINIO_*` in root `.env`)
- You accept an **opt-in** container (larger image, extra port **4566**)

Related: [compose/README.md](../../compose/README.md) · [local-docker-port-conflicts.md](./local-docker-port-conflicts.md) · [infra/aws-local/README.md](../../infra/aws-local/README.md)

---

## Definition — default vs LocalStack path

**Default local dev:** `bun run docker:infra:up` starts Postgres, Mailpit, MinIO, and PowerSync only.

**LocalStack path:** set `LOCALSTACK_ENABLED=true` in root `.env`. The same `docker:infra:up` command also starts LocalStack (Compose profile `localstack`). You then run **`bun run aws:local:deploy`** to push the CDK stack in `infra/aws-local/`.

**Simple analogy:** MinIO is the plant’s **parts warehouse** (photos). LocalStack is a **practice cloud** in the corner for SNS/SQS experiments—the warehouse does not move there unless you deliberately rewire the app.

---

## One-time enable flow

```bash
cp .env.example .env
# Add or uncomment:
# LOCALSTACK_ENABLED=true

bun run docker:infra:up
bun run aws:local:deploy
bun run docker:infra:verify
```

| Step                  | What it does                                                                       |
| --------------------- | ---------------------------------------------------------------------------------- |
| `docker:infra:up`     | Pulls and starts LocalStack when enabled; same PowerSync/MinIO bootstrap as before |
| `aws:local:deploy`    | Waits for `/_localstack/health`, bootstraps CDK, deploys SNS + SQS stack           |
| `docker:infra:verify` | Adds LocalStack health check when enabled                                          |

---

## Environment variables (root `.env`)

| Variable                 | Default                                     | Purpose                                                     |
| ------------------------ | ------------------------------------------- | ----------------------------------------------------------- |
| `LOCALSTACK_ENABLED`     | off                                         | Truthy values: `true`, `1`, `yes`, `on`                     |
| `LOCALSTACK_HOST_PORT`   | `4566`                                      | Host gateway port (loopback bind)                           |
| `LOCALSTACK_SERVICES`    | `s3,sqs,sns,lambda,dynamodb,secretsmanager` | LocalStack `SERVICES`; **`sns` required** for the CDK stack |
| `LOCALSTACK_DEBUG`       | `0`                                         | LocalStack `DEBUG`                                          |
| `LOCALSTACK_PERSISTENCE` | `1`                                         | Persist emulated state in Docker volume                     |
| `LOCALSTACK_IMAGE`       | pinned in Compose                           | Override LocalStack image tag                               |

Compose also honors `AWS_DEFAULT_REGION` (default `us-east-1`) inside the LocalStack container.

---

## MinIO vs LocalStack S3

Both can run at once. ConMon API and web use **MinIO** (`MINIO_ENDPOINT`, presigned uploads). The CDK app does **not** create buckets for inspections. Do not point app storage at LocalStack unless you add an explicit product decision and ADR.

---

## CDK layout (`infra/aws-local/`)

| Resource  | Name                    |
| --------- | ----------------------- |
| SNS topic | `conmon-local-events`   |
| SQS queue | `conmon-local-work`     |
| DLQ       | `conmon-local-work-dlq` |

| Root script                   | Purpose                                 |
| ----------------------------- | --------------------------------------- |
| `bun run aws:local:bootstrap` | `cdklocal bootstrap` only               |
| `bun run aws:local:deploy`    | bootstrap + deploy (no approval prompt) |
| `bun run aws:local:destroy`   | remove stack from LocalStack            |

Optional verification with [awscli-local](https://github.com/localstack/awscli-local):

```bash
awslocal sns list-topics
awslocal sqs list-queues
```

---

## Troubleshooting

### Port 4566 already allocated

Same policy as [local-docker-port-conflicts.md](./local-docker-port-conflicts.md): bump **host** port in `compose/docker-compose.local.yml`, set `LOCALSTACK_HOST_PORT` in `.env`, re-run `docker:infra:up`.

### Large image / slow first pull

LocalStack is heavier than Mailpit or MinIO. Keep `LOCALSTACK_ENABLED` off until you need it.

### Lambda in `LOCALSTACK_SERVICES` but deploy fails

Lambda needs Docker socket access inside the LocalStack container. On Docker Desktop, you may need Enhanced Container Isolation allowlisting for `localstack/localstack` images ([LocalStack FAQ](https://docs.localstack.cloud/aws/getting-started/faq/)). For an SNS/SQS-only demo, remove `lambda` from `LOCALSTACK_SERVICES`.

### `aws:local:deploy` says LocalStack disabled

Set `LOCALSTACK_ENABLED=true`, run `bun run docker:infra:up`, then deploy again.

---

## Production

LocalStack is **not** part of Dokploy/production Compose overlays. Hosted deploy paths are unchanged.

---

## Checklist

- [ ] `LOCALSTACK_ENABLED` only when you need emulated AWS
- [ ] `docker:infra:up` succeeds with verify
- [ ] `aws:local:deploy` prints stack outputs
- [ ] App still uses MinIO for uploads after enabling LocalStack
