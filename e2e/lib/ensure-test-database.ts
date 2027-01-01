import { exec } from "node:child_process"
import { promisify } from "node:util"
import path from "path"
import pg from "pg"

import { repoRoot } from "./load-test-env"

const execAsync = promisify(exec)

function buildAdminConnectionString(databaseUrl: string): {
  databaseName: string
  adminConnectionString: string
} {
  const parsed = new URL(databaseUrl)
  const databaseName = decodeURIComponent(parsed.pathname.replace(/^\//, ""))

  if (!databaseName) {
    throw new Error(`DATABASE_URL must include a database name: ${databaseUrl}`)
  }

  parsed.pathname = "/postgres"
  return {
    databaseName,
    adminConnectionString: parsed.toString(),
  }
}

/** Create test database + pgvector extension (idempotent). */
export async function ensureTestDatabase(databaseUrl: string): Promise<void> {
  const { databaseName, adminConnectionString } =
    buildAdminConnectionString(databaseUrl)
  const adminClient = new pg.Client({
    connectionString: adminConnectionString,
    connectionTimeoutMillis: 10_000,
  })

  await adminClient.connect()

  try {
    const existingDatabase = await adminClient.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [databaseName]
    )

    if (existingDatabase.rowCount === 0) {
      console.log(`📦 Creating test database "${databaseName}"...`)
      await adminClient.query(
        `CREATE DATABASE "${databaseName.replace(/"/g, '""')}"`
      )
    } else {
      console.log(`✔  Test database "${databaseName}" already exists`)
    }
  } finally {
    await adminClient.end()
  }

  const testClient = new pg.Client({
    connectionString: databaseUrl,
    connectionTimeoutMillis: 10_000,
  })
  await testClient.connect()

  try {
    await testClient.query("CREATE EXTENSION IF NOT EXISTS vector")
    console.log(`✔  pgvector extension enabled on "${databaseName}"`)
  } finally {
    await testClient.end()
  }
}

export async function runTestDatabaseMigrations(databaseUrl: string): Promise<void> {
  const databasePackageRoot = path.resolve(repoRoot, "packages/database")
  const migrationEnv = {
    ...process.env,
    DATABASE_URL: databaseUrl,
  }
  const shell = process.platform === "win32" ? "cmd.exe" : "/bin/sh"

  console.log("🔄 Applying Prisma migrations to test database...")

  try {
    await execAsync("bun run db:deploy", {
      cwd: databasePackageRoot,
      env: migrationEnv,
      shell,
    })
    console.log("✔  Test database migrations applied (migrate deploy)")
    return
  } catch {
    console.warn(
      "⚠  migrate deploy failed; falling back to prisma db push.\n" +
        "   Fix migration ordering under packages/database/prisma/migrations for fresh DBs."
    )
  }

  await execAsync("bunx prisma db push --accept-data-loss", {
    cwd: databasePackageRoot,
    env: migrationEnv,
    shell,
  })

  console.log("✔  Test database schema synced (db push)")
}
