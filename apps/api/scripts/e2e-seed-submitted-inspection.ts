import "./lib/ensure-database-url"
import { prisma } from "@repo/database"

import { e2eReferenceSiteSlug, seedConfig } from "./lib/seed-config"

const site = await prisma.site.findFirst({ where: { slug: e2eReferenceSiteSlug } })
const section = site
  ? await prisma.section.findFirst({ where: { siteId: site.id, name: "A SECTION" } })
  : null
const cells = section
  ? await prisma.flotationCell.findMany({
      where: { sectionId: section.id },
      orderBy: { cellNumber: "asc" },
    })
  : []
const cell = cells[0] ?? null
const artisan = await prisma.user.findUnique({ where: { email: seedConfig.artisan.email } })
const components = site
  ? await prisma.componentTemplate.findMany({
      where: { siteId: site.id },
      orderBy: { sortOrder: "asc" },
    })
  : []

if (site && cell && artisan && components.length > 0) {
  const existing = await prisma.inspection.findFirst({
    where: { cellId: cell.id, artisanId: artisan.id, status: "SUBMITTED" },
  })

  if (!existing) {
    const inspection = await prisma.inspection.create({
      data: {
        cellId: cell.id,
        artisanId: artisan.id,
        organizationId: site.organizationId,
        inspectionDate: new Date(),
        status: "SUBMITTED",
        items: {
          create: components.map((component, index) => ({
            componentId: component.id,
            score: index === 0 ? 3 : 5,
            damageNotes: index === 0 ? "E2E seed inspection" : null,
          })),
        },
      },
    })

    console.log(`E2E submitted inspection: ${inspection.id}`)
  }
}

await prisma.$disconnect()
