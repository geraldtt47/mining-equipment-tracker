import pg from "pg"

import { loadTestEnv, requireTestDatabaseUrl } from "../lib/load-test-env"

async function resetTestDatabase(): Promise<void> {
  loadTestEnv()

  const databaseUrl = requireTestDatabaseUrl()
  const parsed = new URL(databaseUrl)
  const databaseName = decodeURIComponent(parsed.pathname.replace(/^\//, ""))

  if (!databaseName || databaseName === "postgres") {
    throw new Error("Refusing to reset the postgres system database.")
  }

  parsed.pathname = "/postgres"
  const adminClient = new pg.Client({ connectionString: parsed.toString() })

  await adminClient.connect()

  try {
    console.log(`🗑️  Dropping test database "${databaseName}"...`)
    await adminClient.query(
      `
        SELECT pg_terminate_backend(pid)
        FROM pg_stat_activity
        WHERE datname = $1 AND pid <> pg_backend_pid()
      `,
      [databaseName]
    )
    await adminClient.query(
      `DROP DATABASE IF EXISTS "${databaseName.replace(/"/g, '""')}"`
    )
    console.log(`✔  Dropped "${databaseName}"`)
  } finally {
    await adminClient.end()
  }
}

resetTestDatabase().catch((error) => {
  console.error("❌ E2E test database reset failed:", error)
  process.exit(1)
})
