import { readFile } from "node:fs/promises"
import path from "node:path"
import { prisma } from "@repo/database"

import {
  MINING_DEMO_ARTISANS,
  MINING_DEMO_SITES,
  type MiningDemoCellFixture,
  type MiningDemoSectionFixture,
  type MiningDemoSiteFixture,
} from "../fixtures/mining-demo.fixture"
import {
  ensureArtisanCellAssignment,
  ensureArtisanSectionAssignment,
  ensureManagerSiteAssignment,
} from "./seed-personnel"
import { getPlaceholderImagesRoot } from "./seed-helpers"
import { putObjectBytes } from "../../src/lib/minio"
import { DEFAULT_COMPONENT_TEMPLATE_NAMES } from "@repo/domain-hierarchy/schemas"

const CELL_IMAGE_PREFIX = "seed/cells"

const CROSS_SITE_ARTISAN_EMAIL = MINING_DEMO_ARTISANS.find((artisan) =>
  artisan.email.startsWith("bongani.khumalo")
)?.email

export type SeededMiningSite = {
  siteId: string
  slug: string
  sections: Array<{
    sectionId: string
    name: string
    cells: Array<{
      cellId: string
      cellNumber: string
      sectionId: string
    }>
  }>
}

type SeededMiningSiteCell =
  SeededMiningSite["sections"][number]["cells"][number]

type DemoSiteRecord = {
  id: string
  organizationId: string
}

async function upsertDemoSite(
  organizationId: string,
  siteFixture: MiningDemoSiteFixture
): Promise<DemoSiteRecord> {
  const site = await prisma.site.upsert({
    where: {
      organizationId_slug: {
        organizationId,
        slug: siteFixture.slug,
      },
    },
    create: {
      name: siteFixture.name,
      slug: siteFixture.slug,
      organizationId,
    },
    update: {
      name: siteFixture.name,
      archivedAt: null,
    },
  })

  await prisma.siteNotificationSetting.upsert({
    where: { siteId: site.id },
    create: { siteId: site.id },
    update: {},
  })

  const componentCount = await prisma.componentTemplate.count({
    where: { siteId: site.id },
  })

  if (componentCount === 0) {
    await prisma.componentTemplate.createMany({
      data: DEFAULT_COMPONENT_TEMPLATE_NAMES.map((name, sortOrder) => ({
        name,
        sortOrder,
        siteId: site.id,
      })),
    })
  }

  return site
}

async function assignManagerForSite(
  siteFixture: MiningDemoSiteFixture,
  siteId: string,
  emailToUserId: Map<string, string>
): Promise<void> {
  const managerId = emailToUserId.get(siteFixture.managerEmail)
  if (!managerId) {
    return
  }

  await ensureManagerSiteAssignment({
    userId: managerId,
    siteId,
  })
}

async function assignSectionArtisans(
  sectionFixture: MiningDemoSectionFixture,
  siteId: string,
  sectionId: string,
  emailToUserId: Map<string, string>
): Promise<void> {
  for (const artisanEmail of sectionFixture.artisanEmails) {
    const artisanId = emailToUserId.get(artisanEmail)
    if (!artisanId) {
      continue
    }

    await ensureArtisanSectionAssignment({
      userId: artisanId,
      siteId,
      sectionId,
    })
  }
}

async function uploadCellHeroImage(
  siteSlug: string,
  cellFixture: MiningDemoCellFixture
): Promise<string | null> {
  if (!cellFixture.heroImageFile) {
    return null
  }

  const imagePath = path.join(
    getPlaceholderImagesRoot(),
    "flotation-cells",
    cellFixture.heroImageFile
  )
  const body = await readFile(imagePath)
  const storageKey = `${CELL_IMAGE_PREFIX}/${siteSlug}/${cellFixture.cellNumber}.jpg`

  await putObjectBytes({
    storageKey,
    body,
    contentType: "image/jpeg",
  })

  return storageKey
}

async function assignPrimaryArtisanToCell(
  sectionFixture: MiningDemoSectionFixture,
  siteId: string,
  sectionId: string,
  cellId: string,
  emailToUserId: Map<string, string>
): Promise<void> {
  const [primaryArtisanEmail] = sectionFixture.artisanEmails
  if (!primaryArtisanEmail) {
    return
  }

  const primaryArtisanId = emailToUserId.get(primaryArtisanEmail)
  if (!primaryArtisanId) {
    return
  }

  await ensureArtisanCellAssignment({
    userId: primaryArtisanId,
    siteId,
    sectionId,
    cellId,
  })
}

async function seedDemoCell(
  site: DemoSiteRecord,
  siteFixture: MiningDemoSiteFixture,
  sectionId: string,
  sectionFixture: MiningDemoSectionFixture,
  cellFixture: MiningDemoCellFixture,
  emailToUserId: Map<string, string>
): Promise<SeededMiningSiteCell> {
  const imageUrl = await uploadCellHeroImage(siteFixture.slug, cellFixture)

  const cell = await prisma.flotationCell.upsert({
    where: {
      sectionId_cellNumber: {
        sectionId,
        cellNumber: cellFixture.cellNumber,
      },
    },
    create: {
      cellNumber: cellFixture.cellNumber,
      cellType: cellFixture.cellType,
      sectionId,
      imageUrl,
    },
    update: {
      cellType: cellFixture.cellType,
      imageUrl,
    },
  })

  await assignPrimaryArtisanToCell(
    sectionFixture,
    site.id,
    sectionId,
    cell.id,
    emailToUserId
  )

  return {
    cellId: cell.id,
    cellNumber: cell.cellNumber,
    sectionId,
  }
}

async function upsertDemoSection(
  site: DemoSiteRecord,
  siteFixture: MiningDemoSiteFixture,
  sectionIndex: number,
  sectionFixture: MiningDemoSectionFixture
): Promise<{ sectionId: string; name: string }> {
  const existingSection = await prisma.section.findFirst({
    where: { siteId: site.id, name: sectionFixture.name },
  })

  const section =
    existingSection ??
    (await prisma.section.create({
      data: {
        name: sectionFixture.name,
        description: `${sectionFixture.name} of ${siteFixture.name}`,
        sortOrder: sectionIndex,
        siteId: site.id,
        organizationId: site.organizationId,
      },
    }))

  return { sectionId: section.id, name: sectionFixture.name }
}

async function seedDemoSection(
  site: DemoSiteRecord,
  siteFixture: MiningDemoSiteFixture,
  sectionIndex: number,
  sectionFixture: MiningDemoSectionFixture,
  emailToUserId: Map<string, string>
): Promise<SeededMiningSite["sections"][number]> {
  const { sectionId, name } = await upsertDemoSection(
    site,
    siteFixture,
    sectionIndex,
    sectionFixture
  )

  await assignSectionArtisans(sectionFixture, site.id, sectionId, emailToUserId)

  const cells: SeededMiningSiteCell[] = []
  for (const cellFixture of sectionFixture.cells) {
    const seededCell = await seedDemoCell(
      site,
      siteFixture,
      sectionId,
      sectionFixture,
      cellFixture,
      emailToUserId
    )
    cells.push(seededCell)
  }

  return {
    sectionId,
    name,
    cells,
  }
}

async function seedMiningDemoSite(
  organizationId: string,
  siteFixture: MiningDemoSiteFixture,
  emailToUserId: Map<string, string>
): Promise<SeededMiningSite> {
  const site = await upsertDemoSite(organizationId, siteFixture)
  await assignManagerForSite(siteFixture, site.id, emailToUserId)

  const sections: SeededMiningSite["sections"] = []
  for (const [sectionIndex, sectionFixture] of siteFixture.sections.entries()) {
    const seededSection = await seedDemoSection(
      site,
      siteFixture,
      sectionIndex,
      sectionFixture,
      emailToUserId
    )
    sections.push(seededSection)
  }

  return {
    siteId: site.id,
    slug: siteFixture.slug,
    sections,
  }
}

export async function seedMiningDemoSites(
  organizationId: string,
  emailToUserId: Map<string, string>
): Promise<SeededMiningSite[]> {
  const seededSites: SeededMiningSite[] = []

  for (const siteFixture of MINING_DEMO_SITES) {
    const seededSite = await seedMiningDemoSite(
      organizationId,
      siteFixture,
      emailToUserId
    )
    seededSites.push(seededSite)
    console.log(
      `Site seed: ${siteFixture.slug} — ${seededSite.sections.length} sections, ${seededSite.sections.reduce((count, section) => count + section.cells.length, 0)} cells.`
    )
  }

  return seededSites
}

/** Gives preview/manager assignment UIs multi-site artisan coverage beyond fixture defaults. */
export async function seedCrossSiteArtisanDemo(
  emailToUserId: Map<string, string>,
  seededSites: SeededMiningSite[]
): Promise<void> {
  if (!CROSS_SITE_ARTISAN_EMAIL) {
    return
  }

  const artisanId = emailToUserId.get(CROSS_SITE_ARTISAN_EMAIL)
  if (!artisanId) {
    return
  }

  const sibanyeSite = seededSites.find(
    (site) => site.slug === "sibanye-stillwater"
  )
  const valterraSite = seededSites.find(
    (site) => site.slug === "valterra-platinum"
  )
  const extraCells = [
    sibanyeSite?.sections[0]?.cells[0],
    valterraSite?.sections[1]?.cells[0],
  ].filter(
    (cell): cell is NonNullable<typeof cell> =>
      cell !== null && cell !== undefined
  )

  for (const cell of extraCells) {
    const site = seededSites.find((candidate) =>
      candidate.sections.some((section) => section.sectionId === cell.sectionId)
    )

    if (!site) {
      continue
    }

    await ensureArtisanCellAssignment({
      userId: artisanId,
      siteId: site.siteId,
      sectionId: cell.sectionId,
      cellId: cell.cellId,
    })
  }
}

export function findSiteFixture(
  slug: string
): MiningDemoSiteFixture | undefined {
  return MINING_DEMO_SITES.find((site) => site.slug === slug)
}
