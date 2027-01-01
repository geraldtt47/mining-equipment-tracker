import { prisma } from "./db"
import { AuditAction } from "@repo/domain-users/schemas"

export async function writeAuditLog(input: {
  organizationId: string
  actorId: string | null
  actorName: string
  action: AuditAction
  resourceType: string
  resourceId?: string
  resourceLabel?: string
  details?: string
  ipAddress?: string | null
}) {
  await prisma.auditLog.create({
    data: {
      organizationId: input.organizationId,
      actorId: input.actorId,
      actorName: input.actorName,
      action: input.action,
      resourceType: input.resourceType,
      resourceId: input.resourceId ?? null,
      resourceLabel: input.resourceLabel ?? null,
      details: input.details ?? null,
      ipAddress: input.ipAddress ?? null,
    },
  })
}
