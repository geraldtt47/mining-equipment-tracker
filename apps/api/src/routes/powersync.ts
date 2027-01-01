import { Router } from "express"

import { getRequestAuthUser } from "../lib/auth-middleware"
import { getRequestOrgContext, requireOrgMember } from "../lib/org-context"
import { sendForbidden, sendZodError } from "../lib/http"
import {
  applyPowerSyncCrud,
  powerSyncCrudSchema,
} from "../lib/inspection-upload"
import { powersyncUploadRateLimit } from "../lib/rate-limit"
import { getPowerSyncJwks, signPowerSyncToken } from "../lib/powersync-jwt"
import { parseAppRole } from "@repo/domain-users/services"

export const powersyncRouter: Router = Router()

powersyncRouter.get("/api/powersync/keys", async (_request, response) => {
  const jwks = await getPowerSyncJwks()
  response.json(jwks)
})

powersyncRouter.get(
  "/api/powersync/token",
  ...requireOrgMember,
  async (request, response) => {
    const authUser = getRequestAuthUser(request)

    if (!authUser) {
      sendForbidden(response)
      return
    }

    const appRole = parseAppRole(authUser.appRole)
    const orgContext = getRequestOrgContext(request)

    if (!appRole || !orgContext) {
      sendForbidden(response)
      return
    }

    const token = await signPowerSyncToken({
      userId: authUser.id,
      appRole,
      organizationId: orgContext.organizationId,
    })
    response.json(token)
  }
)

powersyncRouter.post(
  "/api/powersync/upload",
  ...requireOrgMember,
  powersyncUploadRateLimit,
  async (request, response) => {
    const authUser = getRequestAuthUser(request)
    const orgContext = getRequestOrgContext(request)
    const parsed = powerSyncCrudSchema.safeParse(request.body)

    if (!parsed.success) {
      sendZodError(response, parsed.error)
      return
    }

    if (!authUser || !orgContext) {
      sendForbidden(response)
      return
    }

    const result = await applyPowerSyncCrud({
      userId: orgContext.userId,
      appRole: parseAppRole(authUser.appRole),
      organizationId: orgContext.organizationId,
      crud: parsed.data.crud,
    })

    const status = result.errors.length > 0 && result.applied === 0 ? 400 : 200
    response.status(status).json(result)
  }
)
