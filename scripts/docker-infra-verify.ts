import { loadLocalEnv } from "./docker-infra/load-env"
import { runCompose, runComposeOrExit } from "./docker-infra/compose"
import {
  isLocalStackEnabled,
  localStackHealthUrl,
} from "./docker-infra/localstack"
import { printLocalInfraSummary } from "./docker-infra/summary"
import { statusFail, statusOk } from "./lib/terminal-style"

const POWERSYNC_LIVENESS_PATHS = ["/probes/liveness", "/probes/ready", "/"]

async function checkUrl(name: string, url: string): Promise<boolean> {
  try {
    const response = await fetch(url, { redirect: "follow" })
    if (response.status >= 200 && response.status < 400) {
      console.log(statusOk("OK", `${name} (${response.status}) ${url}`))
      return true
    }
    console.error(statusFail("FAIL", `${name} HTTP ${response.status} ${url}`))
    return false
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error(statusFail("FAIL", `${name} ${url} — ${message}`))
    return false
  }
}

async function checkPowerSync(powersyncPort: string): Promise<boolean> {
  for (const path of POWERSYNC_LIVENESS_PATHS) {
    const url = `http://127.0.0.1:${powersyncPort}${path}`
    try {
      const response = await fetch(url, { redirect: "follow" })
      if (response.status >= 200 && response.status < 500) {
        console.log(statusOk("OK", `PowerSync (${response.status}) ${url}`))
        return true
      }
    } catch {
      // try next path
    }
  }
  console.error(
    statusFail(
      "FAIL",
      `PowerSync — no HTTP response on port ${powersyncPort} (tried ${POWERSYNC_LIVENESS_PATHS.join(", ")})`
    )
  )
  return false
}

function checkPostgresReady(env: ReturnType<typeof loadLocalEnv>): boolean {
  const status = runCompose(
    [
      "exec",
      "-T",
      "db",
      "pg_isready",
      "-U",
      env.POSTGRES_USER ?? "conmon",
      "-d",
      env.POSTGRES_DB ?? "conmon_db",
    ],
    "pipe"
  )
  if (status === 0) {
    console.log(statusOk("OK", "Postgres (pg_isready)"))
    return true
  }
  console.error(
    statusFail("FAIL", "Postgres (pg_isready via docker compose exec db)")
  )
  return false
}

async function main(): Promise<void> {
  console.log("Container status:\n")
  runComposeOrExit(["ps"])

  const env = loadLocalEnv()
  const mailpitUiPort = env.MAILPIT_UI_PORT ?? "8025"
  const minioApiPort = env.MINIO_PORT ?? "9000"
  const minioConsolePort = env.MINIO_CONSOLE_PORT ?? "9001"
  const powersyncPort = env.POWERSYNC_HOST_PORT ?? "8080"
  const localStackEnabled = isLocalStackEnabled(env)

  console.log("\nHTTP / readiness checks:\n")

  const httpChecks: Array<Promise<boolean>> = [
    checkUrl("Mailpit UI", `http://127.0.0.1:${mailpitUiPort}`),
    checkUrl(
      "MinIO API health",
      `http://127.0.0.1:${minioApiPort}/minio/health/live`
    ),
    checkUrl("MinIO console", `http://127.0.0.1:${minioConsolePort}`),
    checkPowerSync(powersyncPort),
  ]

  if (localStackEnabled) {
    httpChecks.push(checkUrl("LocalStack health", localStackHealthUrl(env)))
  }

  const results = await Promise.all(httpChecks)

  const postgresOk = checkPostgresReady(env)
  results.push(postgresOk)

  const allOk = results.every(Boolean)

  if (!allOk) {
    console.error(
      statusFail(
        "Failed",
        "One or more infra services are not reachable on the expected host ports."
      )
    )
    printLocalInfraSummary()
    process.exit(1)
  }

  console.log(statusOk("Success", "All infra endpoints responded."))
  printLocalInfraSummary()
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error)
  console.error(statusFail("Error", message))
  process.exit(1)
})
