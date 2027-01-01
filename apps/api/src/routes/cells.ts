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
import { buildAssignmentScopeKey } from "@repo/domain-assignments/schemas"
import {
  cellQuerySchema,
  createCellSchema,
  updateCellSchema,
} from "@repo/domain-hierarchy/schemas"
import { canMutateHierarchy, parseAppRole } from "@repo/domain-users/services"

export const cellsRouter: Router = Router()

function serializeCell(cell: {
  id: string
  cellNumber: string
  cellType: "STANDARD" | "MECHANICAL" | "PNEUMATIC"
  description: string | null
  imageUrl: string | null
  sectionId: string
  createdAt: Date
  updatedAt: Date
}) {
  return {
    id: cell.id,
    cellNumber: cell.cellNumber,
    cellType: cell.cellType,
    description: cell.description,
    imageUrl: cell.imageUrl,
    sectionId: cell.sectionId,
    ...serializeTimestamps(cell),
  }
}

function emptyToNull(
  value: string | null | undefined
): string | null | undefined {
  if (value === "") {
    return null
  }

  return value
}

async function syncCellArtisans(input: {
  artisanIds: string[]
  siteId: string
  sectionId: string
  cellId: string
}): Promise<void> {
  await prisma.userSiteAssignment.deleteMany({
    where: { cellId: input.cellId },
  })

  for (const artisanId of input.artisanIds) {
    await prisma.userSiteAssignment.create({
      data: {
        userId: artisanId,
        siteId: input.siteId,
        sectionId: input.sectionId,
        cellId: input.cellId,
        scopeKey: buildAssignmentScopeKey({
          userId: artisanId,
          siteId: input.siteId,
          sectionId: input.sectionId,
          cellId: input.cellId,
        }),
      },
    })
  }
}

cellsRouter.get(
  "/api/sites/:siteId/sections/:sectionId/cells",
  ...requireOrgMember,
  async (request, response) => {
    const siteId = readRouteParam(request.params.siteId)
    const sectionId = readRouteParam(request.params.sectionId)
    const orgContext = getRequestOrgContext(request)
    const authUser = getRequestAuthUser(request)
    const query = cellQuerySchema.safeParse(request.query)

    if (!siteId || !sectionId || !orgContext || !authUser) {
      sendForbidden(response)
      return
    }

    if (!query.success) {
      sendZodError(response, query.error)
      return
    }

    const site = await findOrgSite(orgContext.organizationId, siteId)

    if (!site) {
      sendNotFound(response, "Site not found")
      return
    }

    const canRead = await assertSiteReadable({
      appRole: parseAppRole(authUser.appRole),
      userId: authUser.id,
      siteId,
    })

    if (!canRead) {
      sendForbidden(response, "Not assigned to this site")
      return
    }

    const section = await prisma.section.findFirst({
      where: { id: sectionId, siteId },
    })

    if (!section) {
      sendNotFound(response, "Section not found")
      return
    }

    const search = query.data.search?.trim()
    const cells = await prisma.flotationCell.findMany({
      where: {
        sectionId,
        cellType: query.data.cellType,
        ...(search
          ? {
              cellNumber: {
                contains: search,
                mode: "insensitive",
              },
            }
          : {}),
      },
      orderBy: { cellNumber: "asc" },
    })

    response.json({ cells: cells.map(serializeCell) })
  }
)

cellsRouter.post(
  "/api/sites/:siteId/sections/:sectionId/cells",
  ...requireOrgMember,
  async (request, response) => {
    const siteId = readRouteParam(request.params.siteId)
    const sectionId = readRouteParam(request.params.sectionId)
    const authUser = getRequestAuthUser(request)
    const orgContext = getRequestOrgContext(request)
    const parsed = createCellSchema.safeParse(request.body)

    if (!siteId || !sectionId || !authUser || !orgContext) {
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

    const site = await findOrgSite(orgContext.organizationId, siteId)

    if (!site) {
      sendNotFound(response, "Site not found")
      return
    }

    const section = await prisma.section.findFirst({
      where: { id: sectionId, siteId },
    })

    if (!section) {
      sendNotFound(response, "Section not found")
      return
    }

    try {
      const cell = await prisma.flotationCell.create({
        data: {
          cellNumber: parsed.data.cellNumber,
          cellType: parsed.data.cellType,
          description: parsed.data.description,
          imageUrl: emptyToNull(parsed.data.imageUrl) ?? null,
          sectionId,
        },
      })

      if (parsed.data.artisanIds && parsed.data.artisanIds.length > 0) {
        await syncCellArtisans({
          artisanIds: parsed.data.artisanIds,
          siteId,
          sectionId,
          cellId: cell.id,
        })
      }

      response.status(201).json({ cell: serializeCell(cell) })
    } catch (error) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2002"
      ) {
        sendConflict(
          response,
          "A cell with this number already exists in the section"
        )
        return
      }

      throw error
    }
  }
)

cellsRouter.get(
  "/api/cells/:cellId",
  ...requireOrgMember,
  async (request, response) => {
    const cellId = readRouteParam(request.params.cellId)
    const orgContext = getRequestOrgContext(request)
    const authUser = getRequestAuthUser(request)

    if (!cellId || !orgContext || !authUser) {
      sendForbidden(response)
      return
    }

    const cell = await prisma.flotationCell.findUnique({
      where: { id: cellId },
      include: { section: true },
    })

    if (!cell) {
      sendNotFound(response, "Cell not found")
      return
    }

    const site = await findOrgSite(
      orgContext.organizationId,
      cell.section.siteId
    )

    if (!site) {
      sendNotFound(response, "Cell not found")
      return
    }

    const canRead = await assertSiteReadable({
      appRole: parseAppRole(authUser.appRole),
      userId: authUser.id,
      siteId: site.id,
    })

    if (!canRead) {
      sendForbidden(response, "Not assigned to this site")
      return
    }

    response.json({ cell: serializeCell(cell) })
  }
)

cellsRouter.patch(
  "/api/cells/:cellId",
  ...requireOrgMember,
  async (request, response) => {
    const cellId = readRouteParam(request.params.cellId)
    const authUser = getRequestAuthUser(request)
    const orgContext = getRequestOrgContext(request)
    const parsed = updateCellSchema.safeParse(request.body)

    if (!cellId || !authUser || !orgContext) {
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

    const existingCell = await prisma.flotationCell.findUnique({
      where: { id: cellId },
      include: { section: true },
    })

    if (!existingCell) {
      sendNotFound(response, "Cell not found")
      return
    }

    const site = await findOrgSite(
      orgContext.organizationId,
      existingCell.section.siteId
    )

    if (!site) {
      sendNotFound(response, "Cell not found")
      return
    }

    try {
      const cell = await prisma.flotationCell.update({
        where: { id: cellId },
        data: {
          cellNumber: parsed.data.cellNumber,
          cellType: parsed.data.cellType,
          description: parsed.data.description,
          imageUrl:
            parsed.data.imageUrl === undefined
              ? undefined
              : emptyToNull(parsed.data.imageUrl),
        },
      })

      if (parsed.data.artisanIds) {
        await syncCellArtisans({
          artisanIds: parsed.data.artisanIds,
          siteId: site.id,
          sectionId: existingCell.sectionId,
          cellId,
        })
      }

      response.json({ cell: serializeCell(cell) })
    } catch (error) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2002"
      ) {
        sendConflict(
          response,
          "A cell with this number already exists in the section"
        )
        return
      }

      throw error
    }
  }
)

cellsRouter.delete(
  "/api/cells/:cellId",
  ...requireOrgMember,
  async (request, response) => {
    const cellId = readRouteParam(request.params.cellId)
    const authUser = getRequestAuthUser(request)
    const orgContext = getRequestOrgContext(request)

    if (!cellId || !authUser || !orgContext) {
      sendForbidden(response)
      return
    }

    if (!canMutateHierarchy(parseAppRole(authUser.appRole))) {
      sendForbidden(response)
      return
    }

    const existingCell = await prisma.flotationCell.findUnique({
      where: { id: cellId },
      include: { section: true },
    })

    if (!existingCell) {
      sendNotFound(response, "Cell not found")
      return
    }

    const site = await findOrgSite(
      orgContext.organizationId,
      existingCell.section.siteId
    )

    if (!site) {
      sendNotFound(response, "Cell not found")
      return
    }

    await prisma.flotationCell.delete({ where: { id: cellId } })
    response.status(204).send()
  }
)
