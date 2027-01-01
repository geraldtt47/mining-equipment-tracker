import { Router } from "express"

import { prisma } from "../lib/db"
import { getRequestAuthUser } from "../lib/auth-middleware"
import { sendForbidden, sendNotFound } from "../lib/http"
import { getRequestOrgContext, requireOrgMember } from "../lib/org-context"
import { readRouteParam } from "../lib/route-param"
import { canCaptureInspection, parseAppRole } from "@repo/domain-users/services"

const inspectionSelect = {
  id: true,
  cellId: true,
  artisanId: true,
  inspectionDate: true,
  status: true,
  createdAt: true,
  updatedAt: true,
} as const

const inspectionItemSelect = {
  id: true,
  inspectionId: true,
  componentId: true,
  score: true,
  damageNotes: true,
} as const

export const artisanInspectionsRouter: Router = Router()

artisanInspectionsRouter.get(
  "/api/inspections/mine",
  ...requireOrgMember,
  async (request, response) => {
    const orgContext = getRequestOrgContext(request)
    const authUser = getRequestAuthUser(request)

    if (!orgContext || !authUser?.id) {
      sendForbidden(response)
      return
    }

    const inspections = await prisma.inspection.findMany({
      where: {
        artisanId: authUser.id,
        cell: {
          section: {
            site: { organizationId: orgContext.organizationId },
          },
        },
      },
      select: inspectionSelect,
      orderBy: { inspectionDate: "desc" },
    })

    const inspectionIds = inspections.map((inspection) => inspection.id)
    const items =
      inspectionIds.length === 0
        ? []
        : await prisma.inspectionItem.findMany({
            where: { inspectionId: { in: inspectionIds } },
            select: inspectionItemSelect,
          })

    response.json({
      inspections: inspections.map((inspection) => ({
        id: inspection.id,
        cell_id: inspection.cellId,
        artisan_id: inspection.artisanId,
        inspection_date: inspection.inspectionDate.toISOString(),
        status: inspection.status,
        created_at: inspection.createdAt.toISOString(),
        updated_at: inspection.updatedAt.toISOString(),
      })),
      items: items.map((item) => ({
        id: item.id,
        inspection_id: item.inspectionId,
        component_id: item.componentId,
        score: item.score,
        damage_notes: item.damageNotes,
      })),
    })
  }
)

artisanInspectionsRouter.get(
  "/api/inspections/drafts/:inspectionId/ready",
  ...requireOrgMember,
  async (request, response) => {
    const orgContext = getRequestOrgContext(request)
    const authUser = getRequestAuthUser(request)
    const inspectionId = readRouteParam(request.params.inspectionId)
    const appRole = parseAppRole(authUser?.appRole)

    if (!orgContext || !authUser?.id || !inspectionId) {
      sendForbidden(response)
      return
    }

    if (!canCaptureInspection(appRole)) {
      sendForbidden(response, "Insufficient role")
      return
    }

    const inspection = await prisma.inspection.findFirst({
      where: {
        id: inspectionId,
        artisanId: authUser.id,
        status: "DRAFT",
        organizationId: orgContext.organizationId,
      },
      select: { id: true },
    })

    response.setHeader("Cache-Control", "no-store, no-cache, must-revalidate")
    response.setHeader("Pragma", "no-cache")

    if (!inspection) {
      response.status(200).json({ ready: false })
      return
    }

    response.json({ ready: true })
  }
)

artisanInspectionsRouter.delete(
  "/api/inspections/drafts/:inspectionId",
  ...requireOrgMember,
  async (request, response) => {
    const orgContext = getRequestOrgContext(request)
    const authUser = getRequestAuthUser(request)
    const inspectionId = readRouteParam(request.params.inspectionId)
    const appRole = parseAppRole(authUser?.appRole)

    if (!orgContext || !authUser?.id || !inspectionId) {
      sendForbidden(response)
      return
    }

    if (!canCaptureInspection(appRole)) {
      sendForbidden(response, "Insufficient role")
      return
    }

    const inspection = await prisma.inspection.findFirst({
      where: {
        id: inspectionId,
        artisanId: authUser.id,
        status: "DRAFT",
        organizationId: orgContext.organizationId,
      },
      select: { id: true },
    })

    if (!inspection) {
      sendNotFound(response, "Draft inspection not found")
      return
    }

    await prisma.inspection.delete({
      where: { id: inspection.id },
    })

    response.status(204).send()
  }
)
