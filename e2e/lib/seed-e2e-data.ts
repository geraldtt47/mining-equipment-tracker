import { exec } from "node:child_process"
import { promisify } from "node:util"

import { getTestEnvPaths, repoRoot } from "./load-test-env"

const execAsync = promisify(exec)

async function runApiE2eScript(scriptName: string): Promise<void> {
  const { testEnvPath } = getTestEnvPaths()
  const scriptPath = `apps/api/scripts/${scriptName}`
  const command = `bun --env-file="${testEnvPath}" ${scriptPath}`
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

/** Run hierarchy seed for E2E (uses apps/web/.env.test DATABASE_URL). */
export async function seedE2eHierarchy(): Promise<void> {
  await runApiE2eScript("e2e-seed-hierarchy.ts")
}

/** Assign artisan to first cell in A SECTION for inspection E2E. */
export async function seedE2eCellAssignment(): Promise<void> {
  await runApiE2eScript("e2e-seed-cell-assignment.ts")
}

/** Insert a submitted inspection in Postgres for manager export / heat map E2E. */
export async function seedE2eSubmittedInspection(): Promise<void> {
  await runApiE2eScript("e2e-seed-submitted-inspection.ts")
}

/** Remove all sites so admin hierarchy journey can create from empty state. */
export async function clearE2eHierarchy(): Promise<void> {
  await runApiE2eScript("e2e-clear-hierarchy.ts")
}

/** Clear inspections so artisan draft photo rows stay writable in PowerSync. */
export async function clearE2eInspections(): Promise<void> {
  await runApiE2eScript("e2e-clear-inspections.ts")
}
