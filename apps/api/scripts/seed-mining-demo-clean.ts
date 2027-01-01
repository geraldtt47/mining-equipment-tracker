/**
 * Remove all mining demo data: inspections, sites, demo users, MinIO seed prefixes.
 */
import "./lib/ensure-database-url"
import { prisma } from "@repo/database"

import {
  MINING_DEMO_PERSONNEL,
  MINING_DEMO_SITE_SLUGS,
} from "./fixtures/mining-demo.fixture"
import { deleteObjectsByPrefix, formatMinioConnectionHelp } from "../src/lib/minio"

const SEED_PREFIXES = ["seed/"]

async function main() {
  const orgSlug = process.env.SEED_ORG_SLUG ?? "conmon"
  const organization = await prisma.organization.findUnique({
    where: { slug: orgSlug },
  })

  if (!organization) {
    console.log(`Organization ${orgSlug} not found — nothing to clean.`)
    return
  }

  const demoSites = await prisma.site.findMany({
    where: {
      organizationId: organization.id,
      slug: { in: [...MINING_DEMO_SITE_SLUGS] },
    },
    select: { id: true, slug: true },
  })

  for (const site of demoSites) {
    await prisma.site.delete({ where: { id: site.id } })
    console.log(`Deleted site: ${site.slug}`)
  }

  for (const person of MINING_DEMO_PERSONNEL) {
    if (person.email === "admin@admin.com") {
      continue
    }

    const user = await prisma.user.findUnique({
      where: { email: person.email },
    })

    if (!user) {
      continue
    }

    await prisma.member.deleteMany({ where: { userId: user.id } })
    await prisma.session.deleteMany({ where: { userId: user.id } })
    await prisma.account.deleteMany({ where: { userId: user.id } })
    await prisma.user.delete({ where: { id: user.id } })
    console.log(`Deleted user: ${person.email}`)
  }

  for (const prefix of SEED_PREFIXES) {
    try {
      const deletedCount = await deleteObjectsByPrefix(prefix)
      if (deletedCount > 0) {
        console.log(`Deleted ${deletedCount} MinIO objects under ${prefix}`)
      }
    } catch (error) {
      console.warn("Skipped MinIO cleanup — storage unreachable.")
      console.warn(formatMinioConnectionHelp(error))
    }
  }

  console.log("Mining demo clean complete.")
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
