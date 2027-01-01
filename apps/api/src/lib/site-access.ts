import { prisma } from "./db"
import { parseAppRole } from "@repo/domain-users/services"

export async function findOrgSite(organizationId: string, siteId: string) {
  return prisma.site.findFirst({
    where: { id: siteId, organizationId },
  })
}

export async function userAssignedSiteIds(userId: string): Promise<string[]> {
  const assignments = await prisma.userSiteAssignment.findMany({
    where: { userId },
    select: { siteId: true },
  })

  return [...new Set(assignments.map((assignment) => assignment.siteId))]
}

/** @deprecated Use userAssignedSiteIds */
export const artisanAssignedSiteIds = userAssignedSiteIds

export async function canUserAccessSite(
  userId: string,
  siteId: string
): Promise<boolean> {
  const assignment = await prisma.userSiteAssignment.findFirst({
    where: { userId, siteId },
    select: { id: true },
  })

  return Boolean(assignment)
}

/** @deprecated Use canUserAccessSite */
export const canArtisanAccessSite = canUserAccessSite

export async function assertSiteReadable(input: {
  appRole: ReturnType<typeof parseAppRole>
  userId: string
  siteId: string
}): Promise<boolean> {
  if (input.appRole === "ADMIN") {
    return true
  }

  if (input.appRole === "MANAGER" || input.appRole === "ARTISAN") {
    return canUserAccessSite(input.userId, input.siteId)
  }

  return false
}
