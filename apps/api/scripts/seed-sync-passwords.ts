/**
 * Sync demo user passwords from SEED_* env without creating users.
 */
import "./lib/ensure-database-url"
import { prisma } from "@repo/database"

import { syncDemoUserPasswords } from "./lib/seed-users"

async function main() {
  await syncDemoUserPasswords()
  console.log("Password sync complete.")
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
