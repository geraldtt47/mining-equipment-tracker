import "./lib/ensure-database-url"
import { prisma } from "@repo/database"

import { e2eReferenceSiteSlug, seedConfig } from "./lib/seed-config"
import { buildAssignmentScopeKey } from "@repo/domain-assignments/schemas"

const site = await prisma.site.findFirst({
  where: { slug: e2eReferenceSiteSlug },
})
const section = site
  ? await prisma.section.findFirst({
      where: { siteId: site.id, name: "A SECTION" },
    })
  : null
const cells = section
  ? await prisma.flotationCell.findMany({
      where: { sectionId: section.id },
      orderBy: { cellNumber: "asc" },
    })
  : []
const cell = cells[1] ?? cells[0] ?? null
const artisan = await prisma.user.findUnique({
  where: { email: seedConfig.artisan.email },
})
const manager = await prisma.user.findUnique({
  where: { email: seedConfig.manager.email },
})

if (site && manager) {
  const managerScopeKey = buildAssignmentScopeKey({
    userId: manager.id,
    siteId: site.id,
    sectionId: null,
    cellId: null,
  })

  await prisma.userSiteAssignment.upsert({
    where: { scopeKey: managerScopeKey },
    create: {
      scopeKey: managerScopeKey,
      userId: manager.id,
      siteId: site.id,
    },
    update: {},
  })

  console.log(`E2E manager site assignment: ${site.slug}`)
}

if (site && section && cell && artisan) {
  const scopeKey = buildAssignmentScopeKey({
    userId: artisan.id,
    siteId: site.id,
    sectionId: section.id,
    cellId: cell.id,
  })

  await prisma.userSiteAssignment.upsert({
    where: { scopeKey },
    create: {
      scopeKey,
      userId: artisan.id,
      siteId: site.id,
      sectionId: section.id,
      cellId: cell.id,
    },
    update: {},
  })

  console.log(`E2E cell assignment: ${cell.cellNumber}`)
}

await prisma.$disconnect()
