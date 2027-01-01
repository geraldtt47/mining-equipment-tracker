import { prisma } from "./db"
import { serializeTimestamps } from "./serialize"
import { UserSiteManagerDto } from "@repo/domain-users/schemas"

export async function managerHasOverlapWithUser(
  managerId: string,
  targetUserId: string
): Promise<boolean> {
  const managerSiteIds = await prisma.userSiteAssignment.findMany({
    where: { userId: managerId },
    select: { siteId: true },
  })
  const siteIds = [
    ...new Set(managerSiteIds.map((assignment) => assignment.siteId)),
  ]

  if (siteIds.length === 0) {
    return managerId === targetUserId
  }

  const overlap = await prisma.userSiteAssignment.findFirst({
    where: {
      userId: targetUserId,
      siteId: { in: siteIds },
    },
    select: { id: true },
  })

  return overlap !== null
}

export async function resolveSiteManagersForUser(
  userId: string
): Promise<UserSiteManagerDto[]> {
  const assignments = await prisma.userSiteAssignment.findMany({
    where: { userId },
    include: {
      site: { select: { id: true, name: true } },
    },
    orderBy: { site: { name: "asc" } },
  })

  const siteIds = [
    ...new Set(assignments.map((assignment) => assignment.siteId)),
  ]

  if (siteIds.length === 0) {
    return []
  }

  const siteNameById = new Map(
    assignments.map((assignment) => [assignment.siteId, assignment.site.name])
  )

  const managerAssignments = await prisma.userSiteAssignment.findMany({
    where: {
      siteId: { in: siteIds },
      user: { appRole: "MANAGER" },
    },
    include: {
      user: { select: { id: true, name: true, email: true, image: true } },
    },
    orderBy: { user: { name: "asc" } },
  })

  const managersBySite = new Map<string, UserSiteManagerDto>()

  for (const assignment of managerAssignments) {
    const siteName = siteNameById.get(assignment.siteId) ?? "Unknown site"
    const existing = managersBySite.get(assignment.siteId) ?? {
      siteId: assignment.siteId,
      siteName,
      managers: [],
    }

    const alreadyListed = existing.managers.some(
      (manager) => manager.id === assignment.user.id
    )

    if (!alreadyListed) {
      existing.managers.push({
        id: assignment.user.id,
        name: assignment.user.name,
        email: assignment.user.email,
        image: assignment.user.image,
      })
    }

    managersBySite.set(assignment.siteId, existing)
  }

  return siteIds.map((siteId) => {
    const managers = managersBySite.get(siteId)
    if (managers) {
      return managers
    }

    return {
      siteId,
      siteName: siteNameById.get(siteId) ?? "Unknown site",
      managers: [],
    }
  })
}

export function serializeAssignmentRow(assignment: {
  id: string
  scopeKey: string
  userId: string
  siteId: string
  sectionId: string | null
  cellId: string | null
  createdAt: Date
  updatedAt: Date
}) {
  return {
    id: assignment.id,
    scopeKey: assignment.scopeKey,
    userId: assignment.userId,
    siteId: assignment.siteId,
    sectionId: assignment.sectionId,
    cellId: assignment.cellId,
    ...serializeTimestamps(assignment),
  }
}

export async function getUserWorkSummary(userId: string) {
  const [inspectionsSubmitted, breakdownReportsFiled, submittedInspections] =
    await Promise.all([
      prisma.inspection.count({
        where: { artisanId: userId, status: "SUBMITTED" },
      }),
      prisma.breakdownReport.count({
        where: { reportedById: userId },
      }),
      prisma.inspection.findMany({
        where: { artisanId: userId, status: "SUBMITTED" },
        select: {
          cellId: true,
          cell: {
            select: {
              section: {
                select: { siteId: true },
              },
            },
          },
        },
      }),
    ])

  const siteIds = new Set(
    submittedInspections.map((inspection) => inspection.cell.section.siteId)
  )
  const cellIds = new Set(
    submittedInspections.map((inspection) => inspection.cellId)
  )

  return {
    inspectionsSubmitted,
    breakdownReportsFiled,
    sitesInspected: siteIds.size,
    cellsInspected: cellIds.size,
  }
}
