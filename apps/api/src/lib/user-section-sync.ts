import { prisma } from "./db"

type AssignmentScope = {
  userId: string
  siteId: string
  sectionId?: string | null
  cellId?: string | null
}

type DbClient = Pick<
  typeof prisma,
  "section" | "userSectionSync" | "userSiteAssignment"
>

export async function refreshUserSectionSyncForAssignment(
  assignment: AssignmentScope,
  transaction: DbClient = prisma
): Promise<void> {
  if (assignment.sectionId || assignment.cellId) {
    return
  }

  const sections = await transaction.section.findMany({
    where: { siteId: assignment.siteId },
    select: { id: true },
  })

  if (sections.length === 0) {
    return
  }

  await transaction.userSectionSync.createMany({
    data: sections.map((section) => ({
      userId: assignment.userId,
      sectionId: section.id,
      siteId: assignment.siteId,
    })),
    skipDuplicates: true,
  })
}

export async function removeUserSectionSyncForAssignment(
  assignment: AssignmentScope,
  transaction: DbClient = prisma
): Promise<void> {
  if (assignment.sectionId || assignment.cellId) {
    return
  }

  await transaction.userSectionSync.deleteMany({
    where: {
      userId: assignment.userId,
      siteId: assignment.siteId,
    },
  })
}

export async function refreshUserSectionSyncForSite(
  siteId: string,
  transaction: DbClient = prisma
): Promise<void> {
  const siteAssignments = await transaction.userSiteAssignment.findMany({
    where: {
      siteId,
      sectionId: null,
      cellId: null,
    },
    select: {
      userId: true,
      siteId: true,
    },
  })

  if (siteAssignments.length === 0) {
    return
  }

  const sections = await transaction.section.findMany({
    where: { siteId },
    select: { id: true },
  })

  if (sections.length === 0) {
    return
  }

  for (const assignment of siteAssignments) {
    await transaction.userSectionSync.createMany({
      data: sections.map((section) => ({
        userId: assignment.userId,
        sectionId: section.id,
        siteId: assignment.siteId,
      })),
      skipDuplicates: true,
    })
  }
}
