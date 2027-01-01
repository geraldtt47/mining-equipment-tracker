import { Router } from "express"

import { prisma } from "../lib/db"
import { getRequestAuthUser } from "../lib/auth-middleware"
import { getRequestOrgContext, requireOrgMember } from "../lib/org-context"
import { sendForbidden, sendNotFound, sendZodError } from "../lib/http"
import { readRouteParam } from "../lib/route-param"
import { serializeTimestamps } from "../lib/serialize"
import { findOrgSite } from "../lib/site-access"
import {
  updateNotificationSettingsSchema,
  DEFAULT_NOTIFICATION_SETTINGS,
} from "@repo/domain-users/schemas"
import { canMutateHierarchy, parseAppRole } from "@repo/domain-users/services"

export const notificationSettingsRouter: Router = Router()

function serializeSettings(settings: {
  id: string
  siteId: string
  criticalInspection: boolean
  breakdownSubmitted: boolean
  everyInspection: boolean
  createdAt: Date
  updatedAt: Date
}) {
  return {
    id: settings.id,
    siteId: settings.siteId,
    criticalInspection: settings.criticalInspection,
    breakdownSubmitted: settings.breakdownSubmitted,
    everyInspection: settings.everyInspection,
    ...serializeTimestamps(settings),
  }
}

async function loadManagedSite(input: {
  request: Parameters<typeof getRequestOrgContext>[0]
  response: Parameters<typeof sendNotFound>[0]
  siteId: string
}) {
  const orgContext = getRequestOrgContext(input.request)
  const authUser = getRequestAuthUser(input.request)
  const appRole = parseAppRole(authUser?.appRole)

  if (!orgContext || !authUser) {
    sendForbidden(input.response)
    return null
  }

  if (!canMutateHierarchy(appRole)) {
    sendForbidden(input.response, "Insufficient role")
    return null
  }

  const site = await findOrgSite(orgContext.organizationId, input.siteId)

  if (!site) {
    sendNotFound(input.response, "Site not found")
    return null
  }

  return { orgContext, authUser, site }
}

async function getOrCreateSettings(siteId: string) {
  const existing = await prisma.siteNotificationSetting.findUnique({
    where: { siteId },
  })

  if (existing) {
    return existing
  }

  return prisma.siteNotificationSetting.create({
    data: {
      siteId,
      ...DEFAULT_NOTIFICATION_SETTINGS,
    },
  })
}

notificationSettingsRouter.get(
  "/api/sites/:siteId/notification-settings",
  ...requireOrgMember,
  async (request, response) => {
    const siteId = readRouteParam(request.params.siteId)

    if (!siteId) {
      sendNotFound(response, "Site not found")
      return
    }

    const loaded = await loadManagedSite({
      request,
      response,
      siteId,
    })

    if (!loaded) {
      return
    }

    const settings = await getOrCreateSettings(siteId)
    response.json({ settings: serializeSettings(settings) })
  }
)

notificationSettingsRouter.put(
  "/api/sites/:siteId/notification-settings",
  ...requireOrgMember,
  async (request, response) => {
    const siteId = readRouteParam(request.params.siteId)
    const parsed = updateNotificationSettingsSchema.safeParse(request.body)

    if (!siteId) {
      sendNotFound(response, "Site not found")
      return
    }

    if (!parsed.success) {
      sendZodError(response, parsed.error)
      return
    }

    const loaded = await loadManagedSite({
      request,
      response,
      siteId,
    })

    if (!loaded) {
      return
    }

    await getOrCreateSettings(siteId)
    const settings = await prisma.siteNotificationSetting.update({
      where: { siteId },
      data: parsed.data,
    })

    response.json({ settings: serializeSettings(settings) })
  }
)
