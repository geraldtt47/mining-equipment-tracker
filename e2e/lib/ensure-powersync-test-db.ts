import { exec } from "node:child_process"
import { promisify } from "node:util"
import pg from "pg"

import { repoRoot } from "./load-test-env"

const execAsync = promisify(exec)

function parseDatabaseName(databaseUrl: string): string {
  const parsed = new URL(databaseUrl)
  const databaseName = decodeURIComponent(parsed.pathname.replace(/^\//, ""))

  if (!databaseName) {
    throw new Error(`DATABASE_URL must include a database name: ${databaseUrl}`)
  }

  return databaseName
}

function buildAdminConnectionString(databaseUrl: string): string {
  const parsed = new URL(databaseUrl)
  parsed.pathname = "/postgres"
  return parsed.toString()
}

/** Create the PowerSync publication on the E2E database (idempotent). */
async function ensurePublication(databaseUrl: string, databaseName: string): Promise<void> {
  const client = new pg.Client({
    connectionString: databaseUrl,
    connectionTimeoutMillis: 10_000,
  })
  await client.connect()

  try {
    await client.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'powersync') THEN
          CREATE PUBLICATION powersync FOR ALL TABLES;
        END IF;
      END
      $$;
    `)
    console.log(`✔  PowerSync publication ready on "${databaseName}"`)
  } finally {
    await client.end()
  }
}

async function resetPowerSyncStorage(adminConnectionString: string): Promise<void> {
  const client = new pg.Client({
    connectionString: adminConnectionString,
    connectionTimeoutMillis: 10_000,
  })
  await client.connect()

  try {
    await client.query(`
      SELECT pg_terminate_backend(pid)
      FROM pg_stat_activity
      WHERE datname = 'powersync'
        AND pid <> pg_backend_pid();
    `)
    await client.query("DROP DATABASE IF EXISTS powersync")
    await client.query('CREATE DATABASE powersync')
    console.log("✔  PowerSync storage database reset")
  } finally {
    await client.end()
  }
}

/**
 * Point the local PowerSync container at conmon_test so client sync matches API seeds.
 * No-op when Docker is unavailable (unit-only runs).
 */
export async function ensurePowerSyncUsesTestDatabase(databaseUrl: string): Promise<void> {
  const databaseName = parseDatabaseName(databaseUrl)

  if (databaseName === "conmon_db") {
    console.warn("⚠  DATABASE_URL uses conmon_db — skipping PowerSync test override")
    return
  }

  await ensurePublication(databaseUrl, databaseName)

  if (process.env.E2E_SKIP_POWERSYNC_RESTART === "1") {
    console.log("ℹ  E2E_SKIP_POWERSYNC_RESTART=1 — publication only")
    return
  }

  const composeBase =
    "docker compose -p asset-conmon-tracker --env-file .env " +
    "-f compose/docker-compose.yml -f compose/docker-compose.local.yml"
  const shell = process.platform === "win32" ? "cmd.exe" : "/bin/sh"
  const adminConnectionString = buildAdminConnectionString(databaseUrl)

  try {
    await execAsync(`${composeBase} stop powersync`, {
      cwd: repoRoot,
      shell,
    })

    await resetPowerSyncStorage(adminConnectionString)

    await execAsync(`${composeBase} run --rm powersync-db-init`, {
      cwd: repoRoot,
      env: { ...process.env, POSTGRES_DB: databaseName },
      shell,
    })

    await execAsync(`${composeBase} up -d --force-recreate powersync`, {
      cwd: repoRoot,
      env: { ...process.env, POSTGRES_DB: databaseName },
      shell,
    })

    console.log(`✔  PowerSync restarted against "${databaseName}"`)
  } catch (error) {
    if (process.env.CI === "1") {
      throw error
    }

    console.warn(
      "⚠  Could not restart PowerSync for E2E — artisan sync journeys may fail.",
      error instanceof Error ? error.message : error
    )
  }
}
