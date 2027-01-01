import path from "node:path"
import { fileURLToPath } from "node:url"
import { config } from "dotenv"
import { PrismaPg } from "@prisma/adapter-pg"
import pg from "pg"

import { PrismaClient } from "../generated/prisma/client.js"

const packageSrcDir = path.dirname(fileURLToPath(import.meta.url))

// Local dev: root `.env` is not auto-loaded when apps import `@repo/database`.
config({ path: path.resolve(packageSrcDir, "../../../.env") })

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

function createPgPool(): pg.Pool {
  const user = process.env.POSTGRES_USER
  const password = process.env.POSTGRES_PASSWORD
  const database = process.env.POSTGRES_DB
  const useDiscretePostgres =
    Boolean(user && password && database) &&
    (Boolean(process.env.POSTGRES_HOST) || process.env.NODE_ENV === "production")

  // Prefer discrete POSTGRES_* so node-pg gets the raw password.
  // Prisma CLI needs a percent-encoded DATABASE_URL; node-pg does not
  // always decode that the same way, which shows up as P1000 on login.
  if (useDiscretePostgres && user && password && database) {
    return new pg.Pool({
      host: process.env.POSTGRES_HOST ?? "db",
      port: Number(process.env.POSTGRES_PORT ?? 5432),
      user,
      password,
      database,
    })
  }

  const connectionString = process.env.DATABASE_URL

  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Set DATABASE_URL or POSTGRES_USER, POSTGRES_PASSWORD, and POSTGRES_DB."
    )
  }

  return new pg.Pool({ connectionString })
}

function createPrismaClient(): PrismaClient {
  const pool = createPgPool()
  const adapter = new PrismaPg(pool)

  return new PrismaClient({
    adapter,
    log:
      process.env.NODE_ENV === "development"
        ? ["error", "warn"]
        : ["error"],
  })
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient()

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma
}

export { PrismaClient }
export type { AppRole, CellType, OrganizationAiSetting } from "../generated/prisma/client.js"
