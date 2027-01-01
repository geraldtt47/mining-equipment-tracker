import { Router } from "express"

import { prisma } from "../lib/db"

import { findManyWithChunkedInFilter } from "../lib/chunked-in-query"

import { assertSiteReadable } from "../lib/site-access"

import { getRequestAuthUser } from "../lib/auth-middleware"

import { getRequestOrgContext, requireOrgMember } from "../lib/org-context"

import { sendForbidden, sendNotFound } from "../lib/http"

import { readRouteParam } from "../lib/route-param"
import { parseAppRole } from "@repo/domain-users/services"

const inspectionAnalyticsSelect = {
  id: true,

  cellId: true,

  artisanId: true,

  inspectionDate: true,

  status: true,

  createdAt: true,

  updatedAt: true,
} as const

const inspectionItemAnalyticsSelect = {
  id: true,

  inspectionId: true,

  componentId: true,

  score: true,

  damageNotes: true,
} as const

const inspectionPhotoAnalyticsSelect = {
  id: true,

  inspectionId: true,

  componentId: true,

  storageKey: true,

  thumbnailKey: true,
} as const

export const siteAnalyticsRouter: Router = Router({ mergeParams: true })

siteAnalyticsRouter.get(
  "/:siteId/analytics",
  ...requireOrgMember,
  async (request, response) => {
    try {
      const orgContext = getRequestOrgContext(request)

      const authUser = getRequestAuthUser(request)

      const siteId = readRouteParam(request.params.siteId)

      const appRole = parseAppRole(authUser?.appRole)

      if (!orgContext) {
        response.status(500).json({ error: "Missing organization context" })

        return
      }

      if (!siteId || !authUser?.id) {
        response.status(400).json({ error: "Missing site id" })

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

      const cellIds = (
        await prisma.flotationCell.findMany({
          where: {
            section: { siteId },
          },

          select: { id: true },
        })
      )

        .map((cell) => cell.id)

      if (cellIds.length === 0) {
        response.json({ inspections: [], items: [], photos: [] })

        return
      }

      const inspections = await prisma.inspection.findMany({
        where: {
          cellId: { in: cellIds },

          status: "SUBMITTED",
        },

        orderBy: { inspectionDate: "desc" },

        select: inspectionAnalyticsSelect,
      })

      if (inspections.length === 0) {
        response.json({ inspections: [], items: [], photos: [] })

        return
      }

      const inspectionIds = inspections.map((inspection) => inspection.id)

      const [items, photos] = await Promise.all([
        findManyWithChunkedInFilter({
          values: inspectionIds,

          query: (chunk) =>
            prisma.inspectionItem.findMany({
              where: { inspectionId: { in: chunk } },

              select: inspectionItemAnalyticsSelect,
            }),
        }),

        findManyWithChunkedInFilter({
          values: inspectionIds,

          query: (chunk) =>
            prisma.inspectionPhoto.findMany({
              where: { inspectionId: { in: chunk } },

              select: inspectionPhotoAnalyticsSelect,
            }),
        }),
      ])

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

        photos: photos.map((photo) => ({
          id: photo.id,

          inspection_id: photo.inspectionId,

          component_id: photo.componentId,

          storage_key: photo.storageKey,

          thumbnail_key: photo.thumbnailKey,
        })),
      })
    } catch (error) {
      console.error("[site-analytics] failed", error)

      response.status(500).json({ error: "Failed to load site analytics" })
    }
  }
)
