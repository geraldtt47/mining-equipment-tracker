import { Router } from "express"
import { prisma } from "../lib/db"

import { findOrgSite } from "../lib/site-access"
import { getRequestAuthUser } from "../lib/auth-middleware"
import { getRequestOrgContext, requireOrgMember } from "../lib/org-context"
import {
  sendConflict,
  sendForbidden,
  sendNotFound,
  sendZodError,
} from "../lib/http"
import { readRouteParam } from "../lib/route-param"
import { serializeTimestamps } from "../lib/serialize"
import {
  refreshUserSectionSyncForAssignment,
  removeUserSectionSyncForAssignment,
} from "../lib/user-section-sync"
import {
  assignmentQuerySchema,
  buildAssignmentScopeKey,
  createAssignmentSchema,
} from "@repo/domain-assignments/schemas"
import {
  canListAllAssignments,
  canManageAssignments,
  parseAppRole,
} from "@repo/domain-users/services"

export const assignmentsRouter: Router = Router()

function serializeAssignment(assignment: {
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

assignmentsRouter.get(
  "/api/assignments",
  ...requireOrgMember,
  async (request, response) => {
    const orgContext = getRequestOrgContext(request)
    const authUser = getRequestAuthUser(request)
    const query = assignmentQuerySchema.safeParse(request.query)

    if (!orgContext || !authUser) {
      sendForbidden(response)
      return
    }

    if (!query.success) {
      sendZodError(response, query.error)
      return
    }

    const appRole = parseAppRole(authUser.appRole)
    const userIdFilter = canListAllAssignments(appRole)
      ? query.data.userId
      : authUser.id

    const assignments = await prisma.userSiteAssignment.findMany({
      where: {
        ...(userIdFilter ? { userId: userIdFilter } : {}),
        ...(query.data.siteId ? { siteId: query.data.siteId } : {}),
        site: { organizationId: orgContext.organizationId },
      },
      orderBy: { createdAt: "desc" },
    })

    response.json({ assignments: assignments.map(serializeAssignment) })
  }
)

assignmentsRouter.post(
  "/api/assignments",
  ...requireOrgMember,
  async (request, response) => {
    const orgContext = getRequestOrgContext(request)
    const authUser = getRequestAuthUser(request)
    const parsed = createAssignmentSchema.safeParse(request.body)

    if (!orgContext || !authUser) {
      sendForbidden(response)
      return
    }

    if (!parsed.success) {
      sendZodError(response, parsed.error)
      return
    }

    if (!canManageAssignments(parseAppRole(authUser.appRole))) {
      sendForbidden(response)
      return
    }

    const site = await findOrgSite(
      orgContext.organizationId,
      parsed.data.siteId
    )

    if (!site) {
      sendNotFound(response, "Site not found")
      return
    }

    if (parsed.data.sectionId) {
      const section = await prisma.section.findFirst({
        where: { id: parsed.data.sectionId, siteId: parsed.data.siteId },
      })

      if (!section) {
        sendNotFound(response, "Section not found")
        return
      }
    }

    if (parsed.data.cellId && parsed.data.sectionId) {
      const cell = await prisma.flotationCell.findFirst({
        where: { id: parsed.data.cellId, sectionId: parsed.data.sectionId },
      })

      if (!cell) {
        sendNotFound(response, "Cell not found")
        return
      }
    }

    const assignedUser = await prisma.member.findFirst({
      where: {
        userId: parsed.data.userId,
        organizationId: orgContext.organizationId,
      },
    })

    if (!assignedUser) {
      sendNotFound(response, "User not found in organization")
      return
    }

    try {
      const assignment = await prisma.$transaction(async (transaction) => {
        const created = await transaction.userSiteAssignment.create({
          data: {
            userId: parsed.data.userId,
            siteId: parsed.data.siteId,
            sectionId: parsed.data.sectionId,
            cellId: parsed.data.cellId,
            scopeKey: buildAssignmentScopeKey(parsed.data),
          },
        })

        await refreshUserSectionSyncForAssignment(created, transaction)

        return created
      })

      response.status(201).json({ assignment: serializeAssignment(assignment) })
    } catch (error) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2002"
      ) {
        sendConflict(response, "Assignment already exists")
        return
      }

      throw error
    }
  }
)

assignmentsRouter.delete(
  "/api/assignments/:id",
  ...requireOrgMember,
  async (request, response) => {
    const assignmentId = readRouteParam(request.params.id)
    const orgContext = getRequestOrgContext(request)
    const authUser = getRequestAuthUser(request)

    if (!assignmentId || !orgContext || !authUser) {
      sendForbidden(response)
      return
    }

    if (!canManageAssignments(parseAppRole(authUser.appRole))) {
      sendForbidden(response)
      return
    }

    const assignment = await prisma.userSiteAssignment.findFirst({
      where: {
        id: assignmentId,
        site: { organizationId: orgContext.organizationId },
      },
    })

    if (!assignment) {
      sendNotFound(response, "Assignment not found")
      return
    }

    await prisma.$transaction(async (transaction) => {
      await removeUserSectionSyncForAssignment(assignment, transaction)
      await transaction.userSiteAssignment.delete({
        where: { id: assignmentId },
      })
    })
    response.status(204).send()
  }
)
