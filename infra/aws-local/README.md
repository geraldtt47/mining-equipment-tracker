# Local AWS (LocalStack + CDK)

Optional **portfolio / local emulation** stack. ConMon production and local app storage use **MinIO**, not LocalStack S3.

Full guide: [docs/deployment/localstack-and-aws-local-cdk.md](../../docs/deployment/localstack-and-aws-local-cdk.md).

## Quick start

1. In repo root `.env`: `LOCALSTACK_ENABLED=true`
2. `bun run docker:infra:up`
3. `bun run aws:local:deploy`

## What gets deployed

| Resource  | Name                    |
| --------- | ----------------------- |
| SNS topic | `conmon-local-events`   |
| SQS queue | `conmon-local-work`     |
| SQS DLQ   | `conmon-local-work-dlq` |

SNS is subscribed to the main queue. Stack outputs print topic ARN and queue URLs.

## Verify (optional)

Install [awscli-local](https://github.com/localstack/awscli-local) or use `awslocal` from LocalStack tooling:

```bash
awslocal sns list-topics
awslocal sqs list-queues
```

## Commands

| Script                        | Purpose                              |
| ----------------------------- | ------------------------------------ |
| `bun run aws:local:bootstrap` | CDK bootstrap against LocalStack     |
| `bun run aws:local:deploy`    | Bootstrap (if needed) + deploy stack |
| `bun run aws:local:destroy`   | Tear down stack in LocalStack        |

Run from repo root; first deploy installs dependencies in this folder automatically.
