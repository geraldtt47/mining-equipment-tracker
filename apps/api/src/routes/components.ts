import { Router } from "express"
import { prisma } from "../lib/db"

import { assertSiteReadable, findOrgSite } from "../lib/site-access"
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
  createComponentTemplateSchema,
  reorderComponentTemplatesSchema,
  updateComponentTemplateSchema,
} from "@repo/domain-hierarchy/schemas"
import { canMutateHierarchy, parseAppRole } from "@repo/domain-users/services"

export const componentsRouter: Router = Router()

function serializeComponent(component: {
  id: string
  name: string
  sortOrder: number
  siteId: string
  createdAt: Date
  updatedAt: Date
}) {
  return {
    id: component.id,
    name: component.name,
    sortOrder: component.sortOrder,
    siteId: component.siteId,
    ...serializeTimestamps(component),
  }
}

async function loadWritableSite(
  request: Parameters<typeof getRequestOrgContext>[0],
  response: Parameters<typeof sendNotFound>[0],
  siteId: string,
  requireWrite: boolean
) {
  const orgContext = getRequestOrgContext(request)
  const authUser = getRequestAuthUser(request)

  if (!orgContext || !authUser) {
    sendForbidden(response)
    return null
  }

  if (requireWrite && !canMutateHierarchy(parseAppRole(authUser.appRole))) {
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

  return site
}

componentsRouter.get(
  "/api/sites/:siteId/components",
  ...requireOrgMember,
  async (request, response) => {
    const siteId = readRouteParam(request.params.siteId)

    if (!siteId) {
      sendNotFound(response, "Site not found")
      return
    }

    const site = await loadWritableSite(request, response, siteId, false)

    if (!site) {
      return
    }

    const components = await prisma.componentTemplate.findMany({
      where: { siteId },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    })

    response.json({ components: components.map(serializeComponent) })
  }
)

componentsRouter.post(
  "/api/sites/:siteId/components",
  ...requireOrgMember,
  async (request, response) => {
    const siteId = readRouteParam(request.params.siteId)
    const parsed = createComponentTemplateSchema.safeParse(request.body)

    if (!siteId) {
      sendNotFound(response, "Site not found")
      return
    }

    if (!parsed.success) {
      sendZodError(response, parsed.error)
      return
    }

    const site = await loadWritableSite(request, response, siteId, true)

    if (!site) {
      return
    }

    const lastComponent = await prisma.componentTemplate.findFirst({
      where: { siteId },
      orderBy: { sortOrder: "desc" },
      select: { sortOrder: true },
    })

    try {
      const component = await prisma.componentTemplate.create({
        data: {
          name: parsed.data.name,
          sortOrder:
            parsed.data.sortOrder ?? (lastComponent?.sortOrder ?? -1) + 1,
          siteId,
        },
      })

      response.status(201).json({ component: serializeComponent(component) })
    } catch (error) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2002"
      ) {
        sendConflict(response, "A component with this name already exists")
        return
      }

      throw error
    }
  }
)

componentsRouter.patch(
  "/api/sites/:siteId/components/reorder",
  ...requireOrgMember,
  async (request, response) => {
    const siteId = readRouteParam(request.params.siteId)
    const parsed = reorderComponentTemplatesSchema.safeParse(request.body)

    if (!siteId) {
      sendNotFound(response, "Site not found")
      return
    }

    if (!parsed.success) {
      sendZodError(response, parsed.error)
      return
    }

    const site = await loadWritableSite(request, response, siteId, true)

    if (!site) {
      return
    }

    const existingComponents = await prisma.componentTemplate.findMany({
      where: { siteId },
      select: { id: true },
    })
    const existingIds = new Set(
      existingComponents.map((component) => component.id)
    )

    if (
      parsed.data.orderedIds.length !== existingIds.size ||
      parsed.data.orderedIds.some(
        (componentId) => !existingIds.has(componentId)
      )
    ) {
      response.status(400).json({
        error: "ValidationError",
        message: "orderedIds must include every component for this site",
      })
      return
    }

    await prisma.$transaction(
      parsed.data.orderedIds.map((componentId, sortOrder) =>
        prisma.componentTemplate.update({
          where: { id: componentId },
          data: { sortOrder },
        })
      )
    )

    const components = await prisma.componentTemplate.findMany({
      where: { siteId },
      orderBy: { sortOrder: "asc" },
    })

    response.json({ components: components.map(serializeComponent) })
  }
)

componentsRouter.patch(
  "/api/sites/:siteId/components/:id",
  ...requireOrgMember,
  async (request, response) => {
    const siteId = readRouteParam(request.params.siteId)
    const componentId = readRouteParam(request.params.id)
    const parsed = updateComponentTemplateSchema.safeParse(request.body)

    if (!siteId || !componentId) {
      sendNotFound(response, "Component not found")
      return
    }

    if (!parsed.success) {
      sendZodError(response, parsed.error)
      return
    }

    const site = await loadWritableSite(request, response, siteId, true)

    if (!site) {
      return
    }

    const existingComponent = await prisma.componentTemplate.findFirst({
      where: { id: componentId, siteId },
    })

    if (!existingComponent) {
      sendNotFound(response, "Component not found")
      return
    }

    try {
      const component = await prisma.componentTemplate.update({
        where: { id: componentId },
        data: {
          name: parsed.data.name,
          sortOrder: parsed.data.sortOrder,
        },
      })

      response.json({ component: serializeComponent(component) })
    } catch (error) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2002"
      ) {
        sendConflict(response, "A component with this name already exists")
        return
      }

      throw error
    }
  }
)

componentsRouter.delete(
  "/api/sites/:siteId/components/:id",
  ...requireOrgMember,
  async (request, response) => {
    const siteId = readRouteParam(request.params.siteId)
    const componentId = readRouteParam(request.params.id)

    if (!siteId || !componentId) {
      sendNotFound(response, "Component not found")
      return
    }

    const site = await loadWritableSite(request, response, siteId, true)

    if (!site) {
      return
    }

    const existingComponent = await prisma.componentTemplate.findFirst({
      where: { id: componentId, siteId },
    })

    if (!existingComponent) {
      sendNotFound(response, "Component not found")
      return
    }

    await prisma.componentTemplate.delete({ where: { id: componentId } })
    response.status(204).send()
  }
)
