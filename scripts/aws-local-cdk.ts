import { existsSync } from "node:fs"
import { join } from "node:path"
import { loadLocalEnv } from "./docker-infra/load-env"
import {
  isLocalStackEnabled,
  localStackGatewayUrl,
  localStackHealthUrl,
} from "./docker-infra/localstack"
import { PROJECT_ROOT } from "./docker-infra/project-root"
import { runCommand } from "./docker-infra/run-command"

const INFRA_DIR = join(PROJECT_ROOT, "infra", "aws-local")
const HEALTH_POLL_MS = 2_000
const HEALTH_TIMEOUT_MS = 90_000

type CdkCommand = "bootstrap" | "deploy" | "destroy"

function parseCommand(): CdkCommand {
  const command = process.argv[2]?.trim().toLowerCase()
  if (
    command === "bootstrap" ||
    command === "deploy" ||
    command === "destroy"
  ) {
    return command
  }
  console.error(
    "Usage: bun scripts/aws-local-cdk.ts <bootstrap|deploy|destroy>"
  )
  process.exit(1)
}

function assertPrerequisites(env: ReturnType<typeof loadLocalEnv>): void {
  const rootEnv = join(PROJECT_ROOT, ".env")
  if (!existsSync(rootEnv)) {
    console.error("Missing .env — copy .env.example to .env first.")
    process.exit(1)
  }
  if (!isLocalStackEnabled(env)) {
    console.error(
      "LocalStack is disabled. Set LOCALSTACK_ENABLED=true in .env, then bun run docker:infra:up."
    )
    process.exit(1)
  }
  if (!existsSync(join(INFRA_DIR, "package.json"))) {
    console.error(`Missing CDK app at ${INFRA_DIR}`)
    process.exit(1)
  }
}

async function waitForLocalStackHealth(
  env: ReturnType<typeof loadLocalEnv>
): Promise<void> {
  const healthUrl = localStackHealthUrl(env)
  const startedAt = Date.now()

  console.log(`Waiting for LocalStack at ${healthUrl} …`)

  while (Date.now() - startedAt < HEALTH_TIMEOUT_MS) {
    try {
      const response = await fetch(healthUrl)
      if (response.ok) {
        console.log("LocalStack is ready.")
        return
      }
    } catch {
      // keep polling
    }
    await Bun.sleep(HEALTH_POLL_MS)
  }

  console.error(
    `LocalStack did not become healthy within ${HEALTH_TIMEOUT_MS / 1000}s. Run bun run docker:infra:up and check docker compose logs localstack.`
  )
  process.exit(1)
}

function ensureInfraDependencies(): void {
  const nodeModulesPath = join(INFRA_DIR, "node_modules")
  if (existsSync(nodeModulesPath)) {
    return
  }
  console.log("Installing infra/aws-local dependencies (first run) …")
  const install = runCommand("bun", ["install"], {
    cwd: INFRA_DIR,
    stdio: "inherit",
  })
  if ((install.status ?? 1) !== 0) {
    process.exit(install.status ?? 1)
  }
}

function cdkLocalEnv(env: ReturnType<typeof loadLocalEnv>): NodeJS.ProcessEnv {
  const gateway = localStackGatewayUrl(env)
  return {
    ...process.env,
    AWS_ACCESS_KEY_ID: "test",
    AWS_SECRET_ACCESS_KEY: "test",
    AWS_DEFAULT_REGION: env.AWS_DEFAULT_REGION ?? "us-east-1",
    AWS_ENDPOINT_URL: gateway,
    AWS_ENDPOINT_URL_S3: gateway,
    CDK_DEFAULT_ACCOUNT: "000000000000",
    CDK_DEFAULT_REGION: env.AWS_DEFAULT_REGION ?? "us-east-1",
  }
}

function cdkLocalArgs(command: CdkCommand): string[] {
  if (command === "deploy") {
    return ["deploy", "--require-approval", "never"]
  }
  if (command === "destroy") {
    return ["destroy", "--force"]
  }
  return ["bootstrap"]
}

function runCdkLocal(
  command: CdkCommand,
  env: ReturnType<typeof loadLocalEnv>
): void {
  const cdkArgs = cdkLocalArgs(command)

  const result = runCommand("bunx", ["cdklocal", ...cdkArgs], {
    cwd: INFRA_DIR,
    stdio: "inherit",
    env: cdkLocalEnv(env),
  })
  if ((result.status ?? 1) !== 0) {
    process.exit(result.status ?? 1)
  }
}

async function main(): Promise<void> {
  const command = parseCommand()
  const env = loadLocalEnv()
  assertPrerequisites(env)
  await waitForLocalStackHealth(env)
  ensureInfraDependencies()
  if (command === "deploy") {
    runCdkLocal("bootstrap", env)
  }
  runCdkLocal(command, env)
  console.log(`aws:local:${command} finished.`)
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error)
  console.error(message)
  process.exit(1)
})
