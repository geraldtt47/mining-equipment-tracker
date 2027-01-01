/**
 * Remove Manager and Artisan demo users; keep Admin.
 */
import "./lib/ensure-database-url"
import { prisma } from "@repo/database"

import { seedConfig } from "./lib/seed-config"

const demoEmailsToRemove = [
  seedConfig.manager.email,
  seedConfig.artisan.email,
]

async function main() {
  console.log("Stripping demo users (Manager + Artisan)...")

  for (const email of demoEmailsToRemove) {
    const user = await prisma.user.findUnique({ where: { email } })
    if (!user) {
      console.log(`Skip — user not found: ${email}`)
      continue
    }

    await prisma.member.deleteMany({ where: { userId: user.id } })
    await prisma.session.deleteMany({ where: { userId: user.id } })
    await prisma.account.deleteMany({ where: { userId: user.id } })
    await prisma.user.delete({ where: { id: user.id } })
    console.log(`Removed demo user: ${email}`)
  }

  if (process.env.SEED_STRIP_REVOKE_ADMIN_SESSIONS === "1") {
    const adminUser = await prisma.user.findUnique({
      where: { email: seedConfig.admin.email },
    })

    if (adminUser) {
      const deletedSessions = await prisma.session.deleteMany({
        where: { userId: adminUser.id },
      })
      console.log(
        `Revoked ${deletedSessions.count} admin session(s) for ${seedConfig.admin.email}`
      )
    }
  }

  console.log("Demo strip complete — Admin retained.")
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
