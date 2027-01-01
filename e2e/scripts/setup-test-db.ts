import { exec } from "node:child_process"
import { promisify } from "node:util"

import { ensureTestDatabase, runTestDatabaseMigrations } from "../lib/ensure-test-database"
import {
  getTestEnvPaths,
  loadTestEnv,
  repoRoot,
  requireBetterAuthSecret,
  requireTestDatabaseUrl,
} from "../lib/load-test-env"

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

async function main(): Promise<void> {
  loadTestEnv()

  const databaseUrl = requireTestDatabaseUrl()
  requireBetterAuthSecret()

  await ensureTestDatabase(databaseUrl)
  await runTestDatabaseMigrations(databaseUrl)
  await seedTestUsers()

  console.log("\n✅ E2E test database is ready\n")
}

main().catch((error) => {
  console.error("❌ E2E test database setup failed:", error)
  process.exit(1)
})
