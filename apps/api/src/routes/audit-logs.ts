import { Router } from "express"

import { prisma } from "../lib/db"
import { getRequestAuthUser } from "../lib/auth-middleware"
import { getRequestOrgContext, requireOrgMember } from "../lib/org-context"
import { sendForbidden, sendZodError } from "../lib/http"
import { serializeAuditLogRow } from "../lib/serialize"
import { buildManagerAuditLogWhere } from "../lib/manager-scope"
import { auditLogQuerySchema } from "@repo/domain-users/schemas"
import { parseAppRole } from "@repo/domain-users/services"

export const auditLogsRouter: Router = Router()

auditLogsRouter.get(
  "/api/audit-logs",
  ...requireOrgMember,
  async (request, response) => {
    const orgContext = getRequestOrgContext(request)
    const authUser = getRequestAuthUser(request)
    const appRole = parseAppRole(authUser?.appRole)

    if (!orgContext || !authUser) {
      sendForbidden(response)
      return
    }

    if (appRole !== "ADMIN" && appRole !== "MANAGER") {
      sendForbidden(response)
      return
    }

    const parsedQuery = auditLogQuerySchema.safeParse(request.query)

    if (!parsedQuery.success) {
      sendZodError(response, parsedQuery.error)
      return
    }

    const { action, search, limit = 200 } = parsedQuery.data
    const searchTerm = search?.trim()

    const managerScope =
      appRole === "MANAGER"
        ? await buildManagerAuditLogWhere(
            authUser.id,
            orgContext.organizationId
          )
        : { organizationId: orgContext.organizationId }

    const auditLogs = await prisma.auditLog.findMany({
      where: {
        AND: [
          managerScope,
          ...(action ? [{ action }] : []),
          ...(searchTerm
            ? [
                {
                  OR: [
                    {
                      actorName: {
                        contains: searchTerm,
                        mode: "insensitive" as const,
                      },
                    },
                    {
                      resourceLabel: {
                        contains: searchTerm,
                        mode: "insensitive" as const,
                      },
                    },
                    {
                      details: {
                        contains: searchTerm,
                        mode: "insensitive" as const,
                      },
                    },
                    {
                      resourceType: {
                        contains: searchTerm,
                        mode: "insensitive" as const,
                      },
                    },
                  ],
                },
              ]
            : []),
        ],
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    })

    response.json({
      auditLogs: auditLogs.map(serializeAuditLogRow),
    })
  }
)
