import path from "node:path"
import { fileURLToPath } from "node:url"
import { config as loadEnv } from "dotenv"

import { createApp } from "./app"
import { isTransientDatabaseError } from "./lib/database-errors"
import { startPgBoss, stopPgBoss } from "./lib/pg-boss"
import { refreshStorageQuotaStatus } from "./lib/storage-quota"
import { validateProductionEnv } from "./lib/validate-env"

const apiSrcDir = path.dirname(fileURLToPath(import.meta.url))
loadEnv({ path: path.resolve(apiSrcDir, "../../../.env") })
loadEnv({ path: path.resolve(apiSrcDir, "../../.env") })

validateProductionEnv()

const port = Number(process.env.PORT ?? 3000)
const app = createApp()

const server = app.listen(port, () => {
  console.log(`ConMon API listening on http://localhost:${port}`)
})

void startPgBoss().catch((error: unknown) => {
  console.error("[pg-boss] failed to start", error)
})

void refreshStorageQuotaStatus({ force: true }).catch((error: unknown) => {
  console.error("[storage-quota] startup check failed", error)
})

async function shutdown(): Promise<void> {
  await stopPgBoss()
  server.close(() => {
    process.exit(0)
  })
}

process.on("SIGTERM", () => {
  void shutdown()
})
process.on("SIGINT", () => {
  void shutdown()
})

// pg-boss uses pg-pool; a Postgres restart during deploy can reject in-flight queries.
process.on("unhandledRejection", (reason: unknown) => {
  if (isTransientDatabaseError(reason)) {
    console.error("[api] transient database connection error (continuing)", reason)
    return
  }

  console.error("[api] unhandled rejection", reason)
})
