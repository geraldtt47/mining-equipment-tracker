/**
 * Prisma CLI and Dokploy exec shells do not run docker-entrypoint.sh, so
 * DATABASE_URL may be unset even when POSTGRES_* are on the app container.
 */
export function resolveDatabaseUrl(): string {
  const existingUrl = process.env.DATABASE_URL?.trim()
  if (existingUrl) {
    return existingUrl
  }

  const user = process.env.POSTGRES_USER
  const password = process.env.POSTGRES_PASSWORD
  const database = process.env.POSTGRES_DB

  if (!user || !password || !database) {
    throw new Error(
      "DATABASE_URL is not set. Set DATABASE_URL or POSTGRES_USER, POSTGRES_PASSWORD, and POSTGRES_DB.",
    )
  }

  const host = process.env.POSTGRES_HOST ?? "db"
  const port = process.env.POSTGRES_PORT ?? "5432"

  return `postgresql://${encodeURIComponent(user)}:${encodeURIComponent(password)}@${host}:${port}/${encodeURIComponent(database)}?schema=public`
}
