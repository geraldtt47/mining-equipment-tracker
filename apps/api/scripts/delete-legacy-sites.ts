/**
 * Delete legacy / ad-hoc mining sites that are not part of the mining demo seed.
 */
import "./lib/ensure-database-url"
import { prisma } from "@repo/database"

import { seedConfig } from "./lib/seed-config"

const LEGACY_SITE_SLUGS = ["anglo-american", "flotation-plant"] as const
const LEGACY_SITE_NAMES = ["Anglo American", "Flotation Plant"] as const

async function main() {
  const organization = await prisma.organization.findUnique({
    where: { slug: seedConfig.orgSlug },
  })

  if (!organization) {
    console.log(`Organization ${seedConfig.orgSlug} not found — nothing to delete.`)
    return
  }

  const legacySites = await prisma.site.findMany({
    where: {
      organizationId: organization.id,
      OR: [
        { slug: { in: [...LEGACY_SITE_SLUGS] } },
        { name: { in: [...LEGACY_SITE_NAMES] } },
      ],
    },
    select: { id: true, name: true, slug: true },
  })

  if (legacySites.length === 0) {
    console.log("No legacy mining sites found.")
    return
  }

  for (const site of legacySites) {
    await prisma.$transaction(async (transaction) => {
      const cells = await transaction.flotationCell.findMany({
        where: { section: { siteId: site.id } },
        select: { id: true },
      })
      const cellIds = cells.map((cell) => cell.id)

      if (cellIds.length > 0) {
        // InspectionItem.component uses onDelete: Restrict — remove inspections first.
        await transaction.inspection.deleteMany({
          where: { cellId: { in: cellIds } },
        })
        await transaction.breakdownReport.deleteMany({
          where: { cellId: { in: cellIds } },
        })
      }

      await transaction.site.delete({ where: { id: site.id } })
    })

    console.log(`Deleted site: ${site.name} (${site.slug})`)
  }

  console.log(`Legacy site cleanup complete — removed ${legacySites.length} site(s).`)
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
