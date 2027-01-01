import { exec } from "node:child_process"
import { promisify } from "node:util"
import type { FullConfig } from "@playwright/test"

import {
  ensureTestDatabase,
  runTestDatabaseMigrations,
} from "./ensure-test-database"
import { ensurePowerSyncUsesTestDatabase } from "./ensure-powersync-test-db"
import {
  getTestEnvPaths,
  loadTestEnv,
  repoRoot,
  requireBetterAuthSecret,
  requireTestDatabaseUrl,
} from "./load-test-env"
import {
  clearE2eInspections,
  seedE2eCellAssignment,
  seedE2eHierarchy,
} from "./seed-e2e-data"

const execAsync = promisify(exec)

async function seedTestUsers(): Promise<void> {
  const { testEnvPath } = getTestEnvPaths()
  const command = `bun --env-file="${testEnvPath}" apps/api/scripts/seed.ts`

  const { stdout, stderr } = await execAsync(command, {
    cwd: repoRoot,
    env: {
      ...process.env,
      BETTER_AUTH_URL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
      CLIENT_ORIGIN: process.env.CLIENT_ORIGIN || "http://localhost:5173",
    },
    shell: process.platform === "win32" ? "cmd.exe" : "/bin/sh",
  })

  if (stdout.trim()) {
    console.log(stdout.trim())
  }
  if (stderr.trim()) {
    console.error(stderr.trim())
  }
}

async function globalSetup(_config: FullConfig) {
  console.log("\n🚀 Starting global setup...\n")

  loadTestEnv()

  try {
    const databaseUrl = requireTestDatabaseUrl()
    requireBetterAuthSecret()

    await ensureTestDatabase(databaseUrl)
    await runTestDatabaseMigrations(databaseUrl)
    await ensurePowerSyncUsesTestDatabase(databaseUrl)
    await clearE2eInspections()
    await seedTestUsers()
    await seedE2eHierarchy()
    await seedE2eCellAssignment()

    console.log("✅ Test database, users, and E2E hierarchy are ready")
  } catch (error) {
    console.error("❌ Global setup failed:", error)
    throw error
  }
}

export default globalSetup
