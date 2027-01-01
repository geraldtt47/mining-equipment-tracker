import { existsSync } from "node:fs"
import { join } from "node:path"
import { runComposeOrExit } from "./docker-infra/compose"
import { MINIO_IMAGE_MIGRATION_HINT } from "./docker-infra/images"
import { loadLocalEnv } from "./docker-infra/load-env"
import { isLocalStackEnabled } from "./docker-infra/localstack"
import { printLocalInfraSummary } from "./docker-infra/summary"
import { PROJECT_ROOT } from "./docker-infra/project-root"

function assertEnvFile(): void {
  const envPath = join(PROJECT_ROOT, ".env")
  if (!existsSync(envPath)) {
    console.error(
      "Missing .env — copy .env.example to .env and adjust ports if needed."
    )
    process.exit(1)
  }
}

function main(): void {
  assertEnvFile()

  const env = loadLocalEnv()
  const localStackEnabled = isLocalStackEnabled(env)
  const pullServices = localStackEnabled
    ? ["db", "mailpit", "minio", "localstack"]
    : ["db", "mailpit", "minio"]
  const upServices = [...pullServices]

  runComposeOrExit(["pull", ...pullServices], {
    onFailure: MINIO_IMAGE_MIGRATION_HINT,
  })
  runComposeOrExit(["up", "-d", "--wait", ...upServices])
  runComposeOrExit(["run", "--rm", "powersync-db-init"])
  runComposeOrExit(["up", "-d", "--force-recreate", "powersync"])
  runComposeOrExit(["run", "--rm", "--no-deps", "minio-init"])

  console.log("Local infra is up.")
  printLocalInfraSummary()
}

main()
