import * as dotenv from "dotenv"
import path from "path"
import { fileURLToPath } from "url"

const e2eLibRoot = path.dirname(fileURLToPath(import.meta.url))
export const repoRoot = path.resolve(e2eLibRoot, "../..")

const testEnvPath = path.resolve(repoRoot, "apps/web/.env.test")
const localEnvPath = path.resolve(repoRoot, "apps/web/.env.local")

/** Load E2E env — apps/web/.env.test is source of truth for DATABASE_URL. */
export function loadTestEnv(): void {
  // override: true so workflow/shell DATABASE_URL (e.g. CI :5432) does not beat .env.test (:5434).
  dotenv.config({ path: testEnvPath, override: true })
  dotenv.config({ path: localEnvPath })
}

export function getTestEnvPaths() {
  return { testEnvPath, localEnvPath }
}

export function requireTestDatabaseUrl(): string {
  const databaseUrl = process.env.DATABASE_URL?.trim()
  if (!databaseUrl) {
    throw new Error(
      "DATABASE_URL is required in apps/web/.env.test. Copy e2e/.env.example and set conmon_test."
    )
  }
  return databaseUrl
}

export function requireBetterAuthSecret(): string {
  const secret = process.env.BETTER_AUTH_SECRET?.trim()
  if (!secret) {
    throw new Error(
      "BETTER_AUTH_SECRET is required in apps/web/.env.test (copy from your dev env file)."
    )
  }
  return secret
}
