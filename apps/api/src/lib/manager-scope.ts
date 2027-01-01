import { type AppPrismaClient, prisma } from "./db"
import { userAssignedSiteIds } from "./site-access"

type AuditLogWhereInput = NonNullable<
  NonNullable<Parameters<AppPrismaClient["auditLog"]["findMany"]>[0]>["where"]
>

const MANAGER_EXCLUDED_AUDIT_ACTIONS = [
  "AI_SETTINGS_CHANGED",
  "NOTIFICATION_SETTINGS_CHANGED",
] as const

export async function getOverlappingUserIdsForManager(managerId: string): Promise<string[]> {
  const siteIds = await userAssignedSiteIds(managerId)

  if (siteIds.length === 0) {
    return [managerId]
  }

  const assignments = await prisma.userSiteAssignment.findMany({
    where: { siteId: { in: siteIds } },
    select: { userId: true },
  })

  const userIds = new Set(assignments.map((assignment) => assignment.userId))
  userIds.add(managerId)

  return [...userIds]
}

export async function buildManagerAuditLogWhere(
  managerId: string,
  organizationId: string
): Promise<AuditLogWhereInput> {
  const siteIds = await userAssignedSiteIds(managerId)
  const overlappingUserIds = await getOverlappingUserIdsForManager(managerId)

  if (siteIds.length === 0) {
    return {
      organizationId,
      id: "__none__",
    }
  }

  const sections = await prisma.section.findMany({
    where: { siteId: { in: siteIds } },
    select: { id: true },
  })
  const sectionIds = sections.map((section) => section.id)

  const cells = await prisma.flotationCell.findMany({
    where: { sectionId: { in: sectionIds } },
    select: { id: true },
  })
  const cellIds = cells.map((cell) => cell.id)

  const inspections = await prisma.inspection.findMany({
    where: { cellId: { in: cellIds } },
    select: { id: true },
  })
  const inspectionIds = inspections.map((inspection) => inspection.id)

  const assignments = await prisma.userSiteAssignment.findMany({
    where: { siteId: { in: siteIds } },
    select: { id: true },
  })
  const assignmentIds = assignments.map((assignment) => assignment.id)

  const breakdownReports = await prisma.breakdownReport.findMany({
    where: { cellId: { in: cellIds } },
    select: { id: true },
  })
  const breakdownIds = breakdownReports.map((report) => report.id)

  const resourceFilters: AuditLogWhereInput[] = [
    { resourceType: "site", resourceId: { in: siteIds } },
    { resourceType: "section", resourceId: { in: sectionIds } },
    { resourceType: "cell", resourceId: { in: cellIds } },
    { resourceType: "inspection", resourceId: { in: inspectionIds } },
    { resourceType: "assignment", resourceId: { in: assignmentIds } },
    { resourceType: "breakdown_report", resourceId: { in: breakdownIds } },
    { actorId: { in: overlappingUserIds } },
  ]

  return {
    organizationId,
    action: { notIn: [...MANAGER_EXCLUDED_AUDIT_ACTIONS] },
    OR: resourceFilters,
  }
}

export { MANAGER_EXCLUDED_AUDIT_ACTIONS }
