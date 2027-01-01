import { prisma } from "@repo/database"

import {
  MINING_DEMO_SITES,
  type MiningDemoSiteFixture,
} from "../fixtures/mining-demo.fixture"
import type { SeededMiningSite } from "./seed-mining-sites"
import {
  buildCellAssignmentText,
  buildSiteRosterText,
  type SiteRosterSection,
} from "@repo/domain-ai-analysis/services"

async function getUserSummary(userId: string | undefined): Promise<{
  name: string
  email: string
} | null> {
  if (!userId) {
    return null
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true, email: true },
  })

  return user
}

async function getLastSubmittedInspection(cellId: string): Promise<{
  inspectionDate: Date
  inspectorName: string
} | null> {
  const inspection = await prisma.inspection.findFirst({
    where: { cellId, status: "SUBMITTED" },
    orderBy: { inspectionDate: "desc" },
    include: { artisan: { select: { name: true } } },
  })

  if (!inspection) {
    return null
  }

  return {
    inspectionDate: inspection.inspectionDate,
    inspectorName: inspection.artisan.name,
  }
}

function buildSiteRosterSections(
  siteFixture: MiningDemoSiteFixture,
  seededSite: SeededMiningSite,
  emailToUserId: Map<string, string>,
  userNameById: Map<string, string>
): SiteRosterSection[] {
  return siteFixture.sections.map((sectionFixture) => {
    const seededSection = seededSite.sections.find(
      (section) => section.name === sectionFixture.name
    )
    const [primaryEmail] = sectionFixture.artisanEmails
    const primaryUserId = primaryEmail
      ? emailToUserId.get(primaryEmail)
      : undefined

    const artisanNames = sectionFixture.artisanEmails.map((email) => {
      const userId = emailToUserId.get(email)
      return userId ? (userNameById.get(userId) ?? email) : email
    })

    return {
      name: sectionFixture.name,
      artisanNames,
      artisanEmails: sectionFixture.artisanEmails,
      primaryInspectorName: primaryUserId
        ? (userNameById.get(primaryUserId) ?? null)
        : null,
      primaryInspectorEmail: primaryEmail ?? null,
      cellNumbers:
        seededSection?.cells.map((cell) => cell.cellNumber) ??
        sectionFixture.cells.map((cell) => cell.cellNumber),
    }
  })
}

async function upsertKnowledgeChunk(input: {
  organizationId: string
  category: "SITE_ROSTER" | "CELL_ASSIGNMENT"
  title: string
  body: string
  sourceKey: string
}): Promise<void> {
  const existing = await prisma.aiKnowledgeChunk.findUnique({
    where: {
      organizationId_sourceKey: {
        organizationId: input.organizationId,
        sourceKey: input.sourceKey,
      },
    },
    select: { id: true, body: true },
  })

  if (existing?.body === input.body) {
    return
  }

  await prisma.aiKnowledgeChunk.upsert({
    where: {
      organizationId_sourceKey: {
        organizationId: input.organizationId,
        sourceKey: input.sourceKey,
      },
    },
    create: {
      organizationId: input.organizationId,
      category: input.category,
      title: input.title,
      body: input.body,
      sourceKey: input.sourceKey,
    },
    update: {
      category: input.category,
      title: input.title,
      body: input.body,
    },
  })

  if (existing) {
    await prisma.$executeRawUnsafe(
      `UPDATE "AiKnowledgeChunk" SET embedding = NULL WHERE id = $1`,
      existing.id
    )
  }
}

export async function seedMiningDemoAiKnowledge(
  organizationId: string,
  seededSites: SeededMiningSite[],
  emailToUserId: Map<string, string>
): Promise<number> {
  const userIds = [...emailToUserId.values()]
  const users = await prisma.user.findMany({
    where: { id: { in: userIds } },
    select: { id: true, name: true },
  })
  const userNameById = new Map(users.map((user) => [user.id, user.name]))

  let chunkCount = 0

  for (const siteFixture of MINING_DEMO_SITES) {
    const seededSite = seededSites.find(
      (site) => site.slug === siteFixture.slug
    )
    if (!seededSite) {
      continue
    }

    const managerId = emailToUserId.get(siteFixture.managerEmail)
    const manager = await getUserSummary(managerId)
    const sections = buildSiteRosterSections(
      siteFixture,
      seededSite,
      emailToUserId,
      userNameById
    )

    const rosterBody = buildSiteRosterText({
      siteName: siteFixture.name,
      siteSlug: siteFixture.slug,
      managerName: manager?.name ?? null,
      managerEmail: manager?.email ?? siteFixture.managerEmail,
      sections,
    })

    await upsertKnowledgeChunk({
      organizationId,
      category: "SITE_ROSTER",
      title: `${siteFixture.name} personnel roster`,
      body: rosterBody,
      sourceKey: `site:${siteFixture.slug}`,
    })
    chunkCount += 1

    for (const sectionFixture of siteFixture.sections) {
      const seededSection = seededSite.sections.find(
        (section) => section.name === sectionFixture.name
      )
      if (!seededSection) {
        continue
      }

      const [primaryEmail] = sectionFixture.artisanEmails
      const primaryUserId = primaryEmail
        ? emailToUserId.get(primaryEmail)
        : undefined
      const primaryInspector = await getUserSummary(primaryUserId)

      for (const cellFixture of sectionFixture.cells) {
        const seededCell = seededSection.cells.find(
          (cell) => cell.cellNumber === cellFixture.cellNumber
        )
        if (!seededCell) {
          continue
        }

        const lastInspection = await getLastSubmittedInspection(
          seededCell.cellId
        )
        const assignmentBody = buildCellAssignmentText({
          siteName: siteFixture.name,
          siteSlug: siteFixture.slug,
          sectionName: sectionFixture.name,
          cellNumber: cellFixture.cellNumber,
          cellType: cellFixture.cellType,
          primaryInspectorName: primaryInspector?.name ?? null,
          primaryInspectorEmail:
            primaryInspector?.email ?? primaryEmail ?? null,
          managerName: manager?.name ?? null,
          lastSubmittedInspectionDate: lastInspection
            ? lastInspection.inspectionDate.toISOString().slice(0, 10)
            : null,
          lastSubmittedInspectorName: lastInspection?.inspectorName ?? null,
        })

        await upsertKnowledgeChunk({
          organizationId,
          category: "CELL_ASSIGNMENT",
          title: `Cell ${cellFixture.cellNumber} assignment`,
          body: assignmentBody,
          sourceKey: `cell:${cellFixture.cellNumber}`,
        })
        chunkCount += 1
      }
    }
  }

  console.log(
    `AI knowledge seed: ${chunkCount} chunks (rosters + cell assignments).`
  )
  return chunkCount
}
