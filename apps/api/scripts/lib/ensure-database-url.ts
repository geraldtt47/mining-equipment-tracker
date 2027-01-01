/**
 * Dokploy exec sessions do not run docker-entrypoint.sh, so DATABASE_URL
 * may be missing even when POSTGRES_* are set on the app container.
 */
import path from "node:path"
import { fileURLToPath } from "node:url"
import { config } from "dotenv"

const scriptsLibDir = path.dirname(fileURLToPath(import.meta.url))
const rootEnvPath = path.resolve(scriptsLibDir, "../../../../.env")

// Seed scripts run from apps/api; Bun only auto-loads that package's .env.
config({ path: rootEnvPath })

export function ensureDatabaseUrl(): void {
  if (process.env.DATABASE_URL) {
    return
  }

  const user = process.env.POSTGRES_USER
  const password = process.env.POSTGRES_PASSWORD
  const database = process.env.POSTGRES_DB

  if (!user || !password || !database) {
    throw new Error(
      "DATABASE_URL is required. Set DATABASE_URL or POSTGRES_USER, POSTGRES_PASSWORD, and POSTGRES_DB."
    )
  }

  const host = process.env.POSTGRES_HOST ?? "db"
  const port = process.env.POSTGRES_PORT ?? "5432"
  process.env.DATABASE_URL = `postgresql://${encodeURIComponent(user)}:${encodeURIComponent(password)}@${host}:${port}/${encodeURIComponent(database)}?schema=public`
}

ensureDatabaseUrl()
