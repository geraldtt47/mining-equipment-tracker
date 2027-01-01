import { prisma } from "@repo/database"

import { MINING_DEMO_AUDIT_LOG_ENTRIES } from "../fixtures/mining-demo.fixture"
import type { SeededMiningSite } from "./seed-mining-sites"
import { AuditAction } from "@repo/domain-users/schemas"

function resolveActor(
  emailToUserId: Map<string, string>,
  email: string
): { actorId: string; actorName: string } | null {
  const actorId = emailToUserId.get(email)

  if (!actorId) {
    return null
  }

  return {
    actorId,
    actorName: email.split("@")[0]?.replaceAll(".", " ") ?? email,
  }
}

function resolveResourceId(
  entry: (typeof MINING_DEMO_AUDIT_LOG_ENTRIES)[number],
  seededSites: SeededMiningSite[]
): string | undefined {
  if (!entry.siteSlug) {
    return undefined
  }

  const site = seededSites.find(
    (candidate) => candidate.slug === entry.siteSlug
  )
  if (!site) {
    return undefined
  }

  if (
    entry.resourceType === "site" ||
    entry.resourceType === "notification_settings"
  ) {
    return site.siteId
  }

  if (entry.sectionIndex === null || entry.sectionIndex === undefined) {
    return undefined
  }

  const section = site.sections[entry.sectionIndex]
  if (!section) {
    return undefined
  }

  if (entry.resourceType === "assignment") {
    return section.sectionId
  }

  if (entry.cellIndex === null || entry.cellIndex === undefined) {
    return undefined
  }

  return section.cells[entry.cellIndex]?.cellId
}

export async function seedMiningDemoAuditLogs(
  organizationId: string,
  emailToUserId: Map<string, string>,
  seededSites: SeededMiningSite[]
): Promise<void> {
  await prisma.auditLog.deleteMany({
    where: { organizationId },
  })

  const actorNames = await prisma.user.findMany({
    where: { id: { in: [...emailToUserId.values()] } },
    select: { id: true, name: true },
  })
  const actorNameById = new Map(actorNames.map((user) => [user.id, user.name]))
  const now = Date.now()

  await prisma.auditLog.createMany({
    data: MINING_DEMO_AUDIT_LOG_ENTRIES.flatMap((entry) => {
      const actor = resolveActor(emailToUserId, entry.actorEmail)

      if (!actor) {
        return []
      }

      const createdAt = new Date(
        now -
          entry.daysAgo * 24 * 60 * 60 * 1000 -
          (entry.hoursAgo ?? 0) * 60 * 60 * 1000
      )

      return [
        {
          organizationId,
          actorId: actor.actorId,
          actorName: actorNameById.get(actor.actorId) ?? actor.actorName,
          action: entry.action as AuditAction,
          resourceType: entry.resourceType,
          resourceId: resolveResourceId(entry, seededSites) ?? null,
          resourceLabel: entry.resourceLabel ?? null,
          details: entry.details ?? null,
          ipAddress: entry.ipAddress ?? null,
          createdAt,
        },
      ]
    }),
  })
}
