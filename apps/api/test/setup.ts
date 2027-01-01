/**
 * Runs before any test file loads (see apps/api/bunfig.toml).
 * CI has no root `.env`; @repo/auth and @repo/database import on module load.
 */
const testEnvDefaults: Record<string, string> = {
  DATABASE_URL: "postgresql://ci:ci@localhost:5432/conmon_ci?schema=public",
  BETTER_AUTH_SECRET: "ci-test-better-auth-secret-min-32-chars-long",
  BETTER_AUTH_URL: "http://localhost:3000",
  CLIENT_ORIGIN: "http://localhost:5173",
  PG_BOSS_DISABLED: "true",
  OPENAI_API_KEY: "sk-test-ci-dummy",
}

for (const [key, value] of Object.entries(testEnvDefaults)) {
  process.env[key] ??= value
}
