import { Router } from "express"
import { prisma } from "../lib/db"

import { assertSiteReadable, findOrgSite } from "../lib/site-access"
import { getRequestAuthUser } from "../lib/auth-middleware"
import { getRequestOrgContext, requireOrgMember } from "../lib/org-context"
import { sendForbidden, sendNotFound, sendZodError } from "../lib/http"
import { readRouteParam } from "../lib/route-param"
import { serializeTimestamps } from "../lib/serialize"
import { refreshUserSectionSyncForSite } from "../lib/user-section-sync"
import {
  createSectionSchema,
  updateSectionSchema,
} from "@repo/domain-hierarchy/schemas"
import { canMutateHierarchy, parseAppRole } from "@repo/domain-users/services"

export const sectionsRouter: Router = Router()

function serializeSection(section: {
  id: string
  name: string
  description: string | null
  sortOrder: number
  siteId: string
  createdAt: Date
  updatedAt: Date
}) {
  return {
    id: section.id,
    name: section.name,
    description: section.description,
    sortOrder: section.sortOrder,
    siteId: section.siteId,
    ...serializeTimestamps(section),
  }
}

async function loadSiteForRequest(
  request: Parameters<typeof getRequestOrgContext>[0],
  response: Parameters<typeof sendNotFound>[0],
  siteId: string
) {
  const orgContext = getRequestOrgContext(request)
  const authUser = getRequestAuthUser(request)

  if (!orgContext || !authUser) {
    sendForbidden(response)
    return null
  }

  const site = await findOrgSite(orgContext.organizationId, siteId)

  if (!site) {
    sendNotFound(response, "Site not found")
    return null
  }

  const canRead = await assertSiteReadable({
    appRole: parseAppRole(authUser.appRole),
    userId: authUser.id,
    siteId,
  })

  if (!canRead) {
    sendForbidden(response, "Not assigned to this site")
    return null
  }

  return { orgContext, authUser, site }
}

sectionsRouter.get(
  "/api/sites/:siteId/sections",
  ...requireOrgMember,
  async (request, response) => {
    const siteId = readRouteParam(request.params.siteId)

    if (!siteId) {
      sendNotFound(response, "Site not found")
      return
    }

    const loaded = await loadSiteForRequest(request, response, siteId)

    if (!loaded) {
      return
    }

    const sections = await prisma.section.findMany({
      where: { siteId },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    })

    response.json({ sections: sections.map(serializeSection) })
  }
)

sectionsRouter.post(
  "/api/sites/:siteId/sections",
  ...requireOrgMember,
  async (request, response) => {
    const siteId = readRouteParam(request.params.siteId)
    const parsed = createSectionSchema.safeParse(request.body)
    const authUser = getRequestAuthUser(request)

    if (!siteId || !authUser) {
      sendForbidden(response)
      return
    }

    if (!parsed.success) {
      sendZodError(response, parsed.error)
      return
    }

    if (!canMutateHierarchy(parseAppRole(authUser.appRole))) {
      sendForbidden(response)
      return
    }

    const loaded = await loadSiteForRequest(request, response, siteId)

    if (!loaded) {
      return
    }

    const lastSection = await prisma.section.findFirst({
      where: { siteId },
      orderBy: { sortOrder: "desc" },
      select: { sortOrder: true },
    })

    const section = await prisma.$transaction(async (transaction) => {
      const created = await transaction.section.create({
        data: {
          name: parsed.data.name,
          description: parsed.data.description,
          sortOrder:
            parsed.data.sortOrder ?? (lastSection?.sortOrder ?? -1) + 1,
          siteId,
          organizationId: loaded.site.organizationId,
        },
      })

      await refreshUserSectionSyncForSite(siteId, transaction)

      return created
    })

    response.status(201).json({ section: serializeSection(section) })
  }
)

sectionsRouter.patch(
  "/api/sites/:siteId/sections/:sectionId",
  ...requireOrgMember,
  async (request, response) => {
    const siteId = readRouteParam(request.params.siteId)
    const sectionId = readRouteParam(request.params.sectionId)
    const parsed = updateSectionSchema.safeParse(request.body)
    const authUser = getRequestAuthUser(request)

    if (!siteId || !sectionId || !authUser) {
      sendForbidden(response)
      return
    }

    if (!parsed.success) {
      sendZodError(response, parsed.error)
      return
    }

    if (!canMutateHierarchy(parseAppRole(authUser.appRole))) {
      sendForbidden(response)
      return
    }

    const loaded = await loadSiteForRequest(request, response, siteId)

    if (!loaded) {
      return
    }

    const existingSection = await prisma.section.findFirst({
      where: { id: sectionId, siteId },
    })

    if (!existingSection) {
      sendNotFound(response, "Section not found")
      return
    }

    const section = await prisma.section.update({
      where: { id: sectionId },
      data: {
        name: parsed.data.name,
        description: parsed.data.description,
        sortOrder: parsed.data.sortOrder,
      },
    })

    response.json({ section: serializeSection(section) })
  }
)

sectionsRouter.delete(
  "/api/sites/:siteId/sections/:sectionId",
  ...requireOrgMember,
  async (request, response) => {
    const siteId = readRouteParam(request.params.siteId)
    const sectionId = readRouteParam(request.params.sectionId)
    const authUser = getRequestAuthUser(request)

    if (!siteId || !sectionId || !authUser) {
      sendForbidden(response)
      return
    }

    if (!canMutateHierarchy(parseAppRole(authUser.appRole))) {
      sendForbidden(response)
      return
    }

    const loaded = await loadSiteForRequest(request, response, siteId)

    if (!loaded) {
      return
    }

    const existingSection = await prisma.section.findFirst({
      where: { id: sectionId, siteId },
    })

    if (!existingSection) {
      sendNotFound(response, "Section not found")
      return
    }

    await prisma.section.delete({ where: { id: sectionId } })
    response.status(204).send()
  }
)
