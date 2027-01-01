import { Router } from "express"

import { prisma } from "../lib/db"
import { getRequestAuthUser } from "../lib/auth-middleware"
import { sendForbidden, sendNotFound } from "../lib/http"
import { getRequestOrgContext, requireOrgMember } from "../lib/org-context"
import { readRouteParam } from "../lib/route-param"
import { assertSiteReadable } from "../lib/site-access"
import { parseAppRole } from "@repo/domain-users/services"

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

const inspectionPhotoSelect = {
  id: true,
  inspectionId: true,
  componentId: true,
  phase: true,
  storageKey: true,
  thumbnailKey: true,
} as const

export const inspectionsRouter: Router = Router({ mergeParams: true })

inspectionsRouter.get(
  "/:siteId/inspections/:inspectionId",
  ...requireOrgMember,
  async (request, response) => {
    try {
      const orgContext = getRequestOrgContext(request)
      const authUser = getRequestAuthUser(request)
      const siteId = readRouteParam(request.params.siteId)
      const inspectionId = readRouteParam(request.params.inspectionId)
      const appRole = parseAppRole(authUser?.appRole)

      if (!orgContext || !siteId || !inspectionId || !authUser?.id) {
        response.status(400).json({ error: "Missing required parameters" })
        return
      }

      const site = await prisma.site.findFirst({
        where: { id: siteId, organizationId: orgContext.organizationId },
        select: { id: true },
      })

      if (!site) {
        sendNotFound(response, "Site not found")
        return
      }

      const canRead = await assertSiteReadable({
        appRole,
        userId: authUser.id,
        siteId,
      })

      if (!canRead) {
        sendForbidden(response, "You do not have access to this site")
        return
      }

      const inspection = await prisma.inspection.findFirst({
        where: {
          id: inspectionId,
          status: "SUBMITTED",
          cell: {
            section: {
              siteId,
            },
          },
        },
        select: inspectionSelect,
      })

      if (!inspection) {
        sendNotFound(response, "Inspection not found")
        return
      }

      if (appRole === "ARTISAN" && inspection.artisanId !== authUser.id) {
        sendForbidden(response, "You can only view your own inspections")
        return
      }

      const [items, photos] = await Promise.all([
        prisma.inspectionItem.findMany({
          where: { inspectionId },
          select: inspectionItemSelect,
        }),
        prisma.inspectionPhoto.findMany({
          where: { inspectionId },
          select: inspectionPhotoSelect,
        }),
      ])

      response.json({
        inspection: {
          id: inspection.id,
          cell_id: inspection.cellId,
          artisan_id: inspection.artisanId,
          inspection_date: inspection.inspectionDate.toISOString(),
          status: inspection.status,
          created_at: inspection.createdAt.toISOString(),
          updated_at: inspection.updatedAt.toISOString(),
        },
        items: items.map((item) => ({
          id: item.id,
          inspection_id: item.inspectionId,
          component_id: item.componentId,
          score: item.score,
          damage_notes: item.damageNotes,
        })),
        photos: photos.map((photo) => ({
          id: photo.id,
          inspection_id: photo.inspectionId,
          component_id: photo.componentId,
          phase: photo.phase,
          storage_key: photo.storageKey,
          thumbnail_key: photo.thumbnailKey,
        })),
      })
    } catch (error) {
      console.error("[inspections] failed", error)
      response.status(500).json({ error: "Failed to load inspection" })
    }
  }
)
