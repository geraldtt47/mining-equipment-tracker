/**
 * Seed ConMon users and organization (idempotent).
 * Env vars with dev defaults — override in production/Dokploy.
 */
import "./lib/ensure-database-url"
import { getAuth } from "@repo/auth"

import { runSeed } from "./lib/seed-users"

async function main() {
  if (!process.env.BETTER_AUTH_SECRET) {
    process.env.BETTER_AUTH_SECRET = "local-dev-only-better-auth-secret-min-32-chars"
  }

  const syncPasswords = process.env.SEED_SYNC_PASSWORDS === "1"
  const auth = getAuth()

  await runSeed(auth, { syncPasswords })

  console.log("Seed complete. Run bun run seed:mining-demo for full demo data.")
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    const { prisma } = await import("@repo/database")
    await prisma.$disconnect()
  })
