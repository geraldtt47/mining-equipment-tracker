import { AppRole } from "@repo/shared/schemas/roles"

export function serializeTimestamps(record: {
  createdAt: Date
  updatedAt: Date
}) {
  return {
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  }
}

export function serializeUserRow(user: {
  id: string
  name: string
  email: string
  appRole: AppRole
  canCreateSites: boolean
  image?: string | null
  archivedAt?: Date | null
  banned?: boolean
}) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    appRole: user.appRole,
    canCreateSites: user.canCreateSites,
    image: user.image ?? null,
    archivedAt: user.archivedAt?.toISOString() ?? null,
    accessRevoked: user.banned ?? false,
  }
}

export function serializeAuditLogRow(record: {
  id: string
  actorId: string | null
  actorName: string
  action: string
  resourceType: string
  resourceId: string | null
  resourceLabel: string | null
  details: string | null
  ipAddress: string | null
  createdAt: Date
}) {
  return {
    id: record.id,
    actorId: record.actorId,
    actorName: record.actorName,
    action: record.action,
    resourceType: record.resourceType,
    resourceId: record.resourceId,
    resourceLabel: record.resourceLabel,
    details: record.details,
    ipAddress: record.ipAddress,
    createdAt: record.createdAt.toISOString(),
  }
}
