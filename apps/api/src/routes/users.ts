import { Router } from "express"
import { prisma } from "../lib/db"

import { getRequestAuthUser } from "../lib/auth-middleware"
import { getRequestOrgContext, requireOrgMember } from "../lib/org-context"
import { sendForbidden, sendNotFound, sendZodError } from "../lib/http"
import { readRouteParam } from "../lib/route-param"
import { serializeUserRow } from "../lib/serialize"
import { getOverlappingUserIdsForManager } from "../lib/manager-scope"
import { assignUserAvatarFromPool } from "../lib/user-avatar"
import {
  getUserWorkSummary,
  managerHasOverlapWithUser,
  resolveSiteManagersForUser,
  serializeAssignmentRow,
} from "../lib/user-profile"
import {
  archiveUser,
  banUserAccess,
  restoreArchivedUser,
  unbanUserAccess,
} from "../lib/user-lifecycle"
import { listUserWorkItems } from "../lib/user-work"
import { writeAuditLog } from "../lib/write-audit-log"
import {
  patchUserSchema,
  usersListQuerySchema,
  userWorkQuerySchema,
} from "@repo/domain-users/schemas"
import {
  canManageUserLifecycle,
  canPatchUser,
  canViewUser,
  parseAppRole,
} from "@repo/domain-users/services"
import type { AppRole } from "@repo/shared/schemas/roles"

export const usersRouter: Router = Router()

type OrgMemberWithUser = {
  user: {
    id: string
    name: string
    email: string
    appRole: AppRole
    canCreateSites: boolean
    image: string | null
    archivedAt: Date | null
    banned: boolean
    createdAt: Date
  }
}

async function loadOrgMember(
  organizationId: string,
  userId: string
): Promise<OrgMemberWithUser | null> {
  const member = await prisma.member.findFirst({
    where: {
      organizationId,
      userId,
    },
    include: { user: true },
  })

  if (!member) {
    return null
  }

  return {
    user: {
      id: member.user.id,
      name: member.user.name,
      email: member.user.email,
      appRole: member.user.appRole as AppRole,
      canCreateSites: member.user.canCreateSites,
      image: member.user.image,
      archivedAt: member.user.archivedAt,
      banned: member.user.banned,
      createdAt: member.user.createdAt,
    },
  }
}

function filterMembersByUserStatus<
  Member extends { user: { archivedAt: Date | null } },
>(members: Member[], status: "all" | "active" | "archived"): Member[] {
  if (status === "all") {
    return members
  }

  if (status === "archived") {
    return members.filter((member) => member.user.archivedAt !== null)
  }

  return members.filter((member) => member.user.archivedAt === null)
}

usersRouter.get(
  "/api/users",
  ...requireOrgMember,
  async (request, response) => {
    const orgContext = getRequestOrgContext(request)
    const authUser = getRequestAuthUser(request)
    const appRole = parseAppRole(authUser?.appRole)
    const parsedQuery = usersListQuerySchema.safeParse(request.query)

    if (!orgContext || !authUser) {
      sendForbidden(response)
      return
    }

    if (!parsedQuery.success) {
      sendZodError(response, parsedQuery.error)
      return
    }

    if (appRole !== "ADMIN" && appRole !== "MANAGER") {
      sendForbidden(response)
      return
    }

    const members = await prisma.member.findMany({
      where: { organizationId: orgContext.organizationId },
      include: { user: true },
      orderBy: { user: { name: "asc" } },
    })

    const scopedMembers =
      appRole === "MANAGER"
        ? members.filter((member) => {
            const role = member.user.appRole as AppRole
            return role === "ARTISAN" || role === "MANAGER"
          })
        : members

    const filteredMembers =
      appRole === "MANAGER"
        ? (async () => {
            const overlappingUserIds = new Set(
              await getOverlappingUserIdsForManager(authUser.id)
            )
            return scopedMembers.filter((member) =>
              overlappingUserIds.has(member.user.id)
            )
          })()
        : Promise.resolve(scopedMembers)

    const visibleMembers = filterMembersByUserStatus(
      await filteredMembers,
      parsedQuery.data.status
    )

    response.json({
      users: visibleMembers.map((member) =>
        serializeUserRow({
          id: member.user.id,
          name: member.user.name,
          email: member.user.email,
          appRole: member.user.appRole as AppRole,
          canCreateSites: member.user.canCreateSites,
          image: member.user.image,
          archivedAt: member.user.archivedAt,
          banned: member.user.banned,
        })
      ),
    })
  }
)

usersRouter.get(
  "/api/users/:userId",
  ...requireOrgMember,
  async (request, response) => {
    const orgContext = getRequestOrgContext(request)
    const authUser = getRequestAuthUser(request)
    const targetUserId = readRouteParam(request.params.userId)
    const actorRole = parseAppRole(authUser?.appRole)

    if (!orgContext || !authUser || !targetUserId) {
      sendForbidden(response)
      return
    }

    const member = await loadOrgMember(orgContext.organizationId, targetUserId)

    if (!member) {
      sendNotFound(response, "User not found")
      return
    }

    const hasOverlap = await managerHasOverlapWithUser(
      authUser.id,
      targetUserId
    )
    const viewDecision = canViewUser({
      actorRole,
      actorId: authUser.id,
      targetId: targetUserId,
      targetRole: member.user.appRole,
      hasOverlap,
    })

    if (!viewDecision.allowed) {
      sendForbidden(response, viewDecision.message)
      return
    }

    const [assignments, siteManagers, workSummary] = await Promise.all([
      prisma.userSiteAssignment.findMany({
        where: { userId: targetUserId },
        orderBy: { createdAt: "asc" },
      }),
      resolveSiteManagersForUser(targetUserId),
      getUserWorkSummary(targetUserId),
    ])

    response.json({
      profile: {
        ...serializeUserRow(member.user),
        memberSince: member.user.createdAt.toISOString(),
        assignments: assignments.map(serializeAssignmentRow),
        siteManagers,
        workSummary,
      },
    })
  }
)

usersRouter.get(
  "/api/users/:userId/work",
  ...requireOrgMember,
  async (request, response) => {
    const orgContext = getRequestOrgContext(request)
    const authUser = getRequestAuthUser(request)
    const targetUserId = readRouteParam(request.params.userId)
    const actorRole = parseAppRole(authUser?.appRole)
    const parsedQuery = userWorkQuerySchema.safeParse(request.query)

    if (!orgContext || !authUser || !targetUserId) {
      sendForbidden(response)
      return
    }

    if (!parsedQuery.success) {
      sendZodError(response, parsedQuery.error)
      return
    }

    const member = await loadOrgMember(orgContext.organizationId, targetUserId)

    if (!member) {
      sendNotFound(response, "User not found")
      return
    }

    const hasOverlap = await managerHasOverlapWithUser(
      authUser.id,
      targetUserId
    )
    const viewDecision = canViewUser({
      actorRole,
      actorId: authUser.id,
      targetId: targetUserId,
      targetRole: member.user.appRole,
      hasOverlap,
    })

    if (!viewDecision.allowed) {
      sendForbidden(response, viewDecision.message)
      return
    }

    const work = await listUserWorkItems(targetUserId, parsedQuery.data)
    response.json(work)
  }
)

async function assertLifecycleAccess(input: {
  response: Parameters<typeof sendForbidden>[0]
  authUser: NonNullable<ReturnType<typeof getRequestAuthUser>>
  actorRole: AppRole | null
  targetUserId: string
  organizationId: string
}): Promise<OrgMemberWithUser | null> {
  const { response, authUser, actorRole, targetUserId, organizationId } = input
  const member = await loadOrgMember(organizationId, targetUserId)

  if (!member) {
    sendNotFound(response, "User not found")
    return null
  }

  const hasOverlap = await managerHasOverlapWithUser(authUser.id, targetUserId)
  const decision = canManageUserLifecycle({
    actorRole,
    actorId: authUser.id,
    targetId: targetUserId,
    targetRole: member.user.appRole,
    hasOverlap,
  })

  if (!decision.allowed) {
    sendForbidden(response, decision.message)
    return null
  }

  return member
}

usersRouter.post(
  "/api/users/:userId/archive",
  ...requireOrgMember,
  async (request, response) => {
    const orgContext = getRequestOrgContext(request)
    const authUser = getRequestAuthUser(request)
    const targetUserId = readRouteParam(request.params.userId)
    const actorRole = parseAppRole(authUser?.appRole)

    if (!orgContext || !authUser || !targetUserId) {
      sendForbidden(response)
      return
    }

    const member = await assertLifecycleAccess({
      response,
      authUser,
      actorRole,
      targetUserId,
      organizationId: orgContext.organizationId,
    })

    if (!member) {
      return
    }

    if (member.user.archivedAt) {
      response.status(400).json({
        error: "ValidationError",
        message: "User is already archived",
      })
      return
    }

    await archiveUser(targetUserId)

    await writeAuditLog({
      organizationId: orgContext.organizationId,
      actorId: authUser.id,
      actorName: authUser.name,
      action: "USER_ARCHIVED",
      resourceType: "user",
      resourceId: targetUserId,
      resourceLabel: member.user.name,
      ipAddress: request.ip ?? null,
    })

    const updatedMember = await loadOrgMember(
      orgContext.organizationId,
      targetUserId
    )

    response.json({
      user: serializeUserRow(updatedMember!.user),
    })
  }
)

usersRouter.post(
  "/api/users/:userId/restore",
  ...requireOrgMember,
  async (request, response) => {
    const orgContext = getRequestOrgContext(request)
    const authUser = getRequestAuthUser(request)
    const targetUserId = readRouteParam(request.params.userId)
    const actorRole = parseAppRole(authUser?.appRole)

    if (!orgContext || !authUser || !targetUserId) {
      sendForbidden(response)
      return
    }

    const member = await assertLifecycleAccess({
      response,
      authUser,
      actorRole,
      targetUserId,
      organizationId: orgContext.organizationId,
    })

    if (!member) {
      return
    }

    if (!member.user.archivedAt) {
      response.status(400).json({
        error: "ValidationError",
        message: "User is not archived",
      })
      return
    }

    await restoreArchivedUser(targetUserId)

    await writeAuditLog({
      organizationId: orgContext.organizationId,
      actorId: authUser.id,
      actorName: authUser.name,
      action: "USER_RESTORED",
      resourceType: "user",
      resourceId: targetUserId,
      resourceLabel: member.user.name,
      ipAddress: request.ip ?? null,
    })

    const updatedMember = await loadOrgMember(
      orgContext.organizationId,
      targetUserId
    )

    response.json({
      user: serializeUserRow(updatedMember!.user),
    })
  }
)

usersRouter.post(
  "/api/users/:userId/revoke-access",
  ...requireOrgMember,
  async (request, response) => {
    const orgContext = getRequestOrgContext(request)
    const authUser = getRequestAuthUser(request)
    const targetUserId = readRouteParam(request.params.userId)
    const actorRole = parseAppRole(authUser?.appRole)

    if (!orgContext || !authUser || !targetUserId) {
      sendForbidden(response)
      return
    }

    const member = await assertLifecycleAccess({
      response,
      authUser,
      actorRole,
      targetUserId,
      organizationId: orgContext.organizationId,
    })

    if (!member) {
      return
    }

    if (member.user.banned) {
      response.status(400).json({
        error: "ValidationError",
        message: "User access is already revoked",
      })
      return
    }

    await banUserAccess({
      userId: targetUserId,
      banReason: "Platform access revoked",
    })

    await writeAuditLog({
      organizationId: orgContext.organizationId,
      actorId: authUser.id,
      actorName: authUser.name,
      action: "USER_ACCESS_REVOKED",
      resourceType: "user",
      resourceId: targetUserId,
      resourceLabel: member.user.name,
      ipAddress: request.ip ?? null,
    })

    const updatedMember = await loadOrgMember(
      orgContext.organizationId,
      targetUserId
    )

    response.json({
      user: serializeUserRow(updatedMember!.user),
    })
  }
)

usersRouter.post(
  "/api/users/:userId/restore-access",
  ...requireOrgMember,
  async (request, response) => {
    const orgContext = getRequestOrgContext(request)
    const authUser = getRequestAuthUser(request)
    const targetUserId = readRouteParam(request.params.userId)
    const actorRole = parseAppRole(authUser?.appRole)

    if (!orgContext || !authUser || !targetUserId) {
      sendForbidden(response)
      return
    }

    const member = await assertLifecycleAccess({
      response,
      authUser,
      actorRole,
      targetUserId,
      organizationId: orgContext.organizationId,
    })

    if (!member) {
      return
    }

    if (!member.user.banned) {
      response.status(400).json({
        error: "ValidationError",
        message: "User access is not revoked",
      })
      return
    }

    if (member.user.archivedAt) {
      response.status(400).json({
        error: "ValidationError",
        message:
          "Restore the archived user instead of restoring access separately",
      })
      return
    }

    await unbanUserAccess(targetUserId)

    await writeAuditLog({
      organizationId: orgContext.organizationId,
      actorId: authUser.id,
      actorName: authUser.name,
      action: "USER_ACCESS_RESTORED",
      resourceType: "user",
      resourceId: targetUserId,
      resourceLabel: member.user.name,
      ipAddress: request.ip ?? null,
    })

    const updatedMember = await loadOrgMember(
      orgContext.organizationId,
      targetUserId
    )

    response.json({
      user: serializeUserRow(updatedMember!.user),
    })
  }
)

usersRouter.patch(
  "/api/users/:userId",
  ...requireOrgMember,
  async (request, response) => {
    const orgContext = getRequestOrgContext(request)
    const authUser = getRequestAuthUser(request)
    const targetUserId = readRouteParam(request.params.userId)
    const parsed = patchUserSchema.safeParse(request.body)

    if (!orgContext || !authUser || !targetUserId) {
      sendForbidden(response)
      return
    }

    if (!parsed.success) {
      sendZodError(response, parsed.error)
      return
    }

    const member = await prisma.member.findFirst({
      where: {
        organizationId: orgContext.organizationId,
        userId: targetUserId,
      },
      include: { user: true },
    })

    if (!member) {
      sendNotFound(response, "User not found")
      return
    }

    const decision = canPatchUser({
      actorRole: parseAppRole(authUser.appRole),
      targetRole: member.user.appRole as AppRole,
      nextRole: parsed.data.appRole,
      settingCanCreateSites: parsed.data.canCreateSites !== undefined,
    })

    if (!decision.allowed) {
      sendForbidden(response, decision.message)
      return
    }

    const previousRole = member.user.appRole as AppRole
    const previousCanCreateSites = member.user.canCreateSites

    const user = await prisma.user.update({
      where: { id: targetUserId },
      data: {
        appRole: parsed.data.appRole,
        canCreateSites: parsed.data.canCreateSites,
      },
    })

    const roleChanged =
      parsed.data.appRole !== undefined &&
      parsed.data.appRole !== previousRole
    const canCreateSitesChanged =
      parsed.data.canCreateSites !== undefined &&
      parsed.data.canCreateSites !== previousCanCreateSites

    if (roleChanged || canCreateSitesChanged) {
      const detailParts: string[] = []

      if (roleChanged && parsed.data.appRole) {
        detailParts.push(
          `Changed app role from ${previousRole} to ${parsed.data.appRole}.`
        )
      }

      if (canCreateSitesChanged && parsed.data.canCreateSites !== undefined) {
        detailParts.push(
          parsed.data.canCreateSites
            ? "Granted site creation permission."
            : "Revoked site creation permission."
        )
      }

      await writeAuditLog({
        organizationId: orgContext.organizationId,
        actorId: authUser.id,
        actorName: authUser.name,
        action: "USER_ROLE_CHANGED",
        resourceType: "user",
        resourceId: targetUserId,
        resourceLabel: member.user.name,
        details: detailParts.join(" "),
        ipAddress: request.ip ?? null,
      })
    }

    response.json({
      user: serializeUserRow({
        id: user.id,
        name: user.name,
        email: user.email,
        appRole: user.appRole as AppRole,
        canCreateSites: user.canCreateSites,
        image: user.image,
        archivedAt: user.archivedAt,
        banned: user.banned,
      }),
    })
  }
)

usersRouter.post(
  "/api/users/:userId/assign-avatar",
  ...requireOrgMember,
  async (request, response) => {
    const orgContext = getRequestOrgContext(request)
    const authUser = getRequestAuthUser(request)
    const targetUserId = readRouteParam(request.params.userId)
    const actorRole = parseAppRole(authUser?.appRole)

    if (!orgContext || !authUser || !targetUserId) {
      sendForbidden(response)
      return
    }

    const isSelf = targetUserId === authUser.id
    const canAssignForOthers = actorRole === "ADMIN" || actorRole === "MANAGER"

    if (!isSelf && !canAssignForOthers) {
      sendForbidden(response)
      return
    }

    const member = await prisma.member.findFirst({
      where: {
        organizationId: orgContext.organizationId,
        userId: targetUserId,
      },
      include: { user: true },
    })

    if (!member) {
      sendNotFound(response, "User not found")
      return
    }

    const imageUrl = await assignUserAvatarFromPool({
      userId: member.user.id,
      email: member.user.email,
      appRole: member.user.appRole as AppRole,
    })

    response.json({
      user: serializeUserRow({
        id: member.user.id,
        name: member.user.name,
        email: member.user.email,
        appRole: member.user.appRole as AppRole,
        canCreateSites: member.user.canCreateSites,
        image: imageUrl ?? member.user.image,
        archivedAt: member.user.archivedAt,
        banned: member.user.banned,
      }),
    })
  }
)
