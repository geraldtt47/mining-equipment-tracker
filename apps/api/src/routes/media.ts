import { Router } from "express"
import { randomUUID } from "node:crypto"

import { prisma } from "../lib/db"
import { getRequestAuthUser } from "../lib/auth-middleware"
import { getRequestOrgContext, requireOrgMember } from "../lib/org-context"
import { sendForbidden, sendNotFound, sendZodError } from "../lib/http"
import { createPresignedGetUrl, createPresignedPutUrl } from "../lib/minio"
import { findOrgSite } from "../lib/site-access"
import {
  mediaPresignSchema,
  mediaViewSchema,
} from "@repo/domain-inspections/schemas"
import {
  canCaptureInspection,
  canFileBreakdown,
  canViewSubmittedInspections,
  parseAppRole,
} from "@repo/domain-users/services"

export const mediaRouter: Router = Router()

mediaRouter.post(
  "/api/media/presign",
  ...requireOrgMember,
  async (request, response) => {
    const parsed = mediaPresignSchema.safeParse(request.body)
    const authUser = getRequestAuthUser(request)
    const orgContext = getRequestOrgContext(request)
    const appRole = parseAppRole(authUser?.appRole)

    if (!parsed.success) {
      sendZodError(response, parsed.error)
      return
    }

    if (!authUser || !orgContext) {
      sendForbidden(response)
      return
    }

    const { purpose, inspectionId, componentId, contentType } = parsed.data

    if (purpose === "inspection") {
      if (!canCaptureInspection(appRole)) {
        sendForbidden(response, "Insufficient role")
        return
      }
      if (!inspectionId || !componentId) {
        response.status(400).json({
          error: "ValidationError",
          message:
            "inspectionId and componentId are required for inspection photos",
        })
        return
      }

      const inspection = await prisma.inspection.findUnique({
        where: { id: inspectionId },
        include: { cell: { include: { section: true } } },
      })

      if (!inspection || inspection.artisanId !== authUser.id) {
        sendForbidden(response, "Inspection not owned")
        return
      }

      const site = await findOrgSite(
        orgContext.organizationId,
        inspection.cell.section.siteId
      )
      if (!site) {
        sendNotFound(response, "Inspection not found")
        return
      }

      if (inspection.status === "SUBMITTED") {
        sendForbidden(response, "Submitted inspections are immutable")
        return
      }

      const extension = contentType === "image/jpeg" ? "jpg" : "webp"
      const storageKey = `inspections/${orgContext.organizationId}/${inspectionId}/${componentId}/${randomUUID()}.${extension}`
      const presign = await createPresignedPutUrl(storageKey, contentType)
      response.json(presign)
      return
    }

    if (!canFileBreakdown(appRole)) {
      sendForbidden(response, "Insufficient role")
      return
    }

    const storageKey = `breakdowns/${orgContext.organizationId}/${randomUUID()}.webp`
    const presign = await createPresignedPutUrl(storageKey)
    response.json(presign)
  }
)

mediaRouter.post(
  "/api/media/view",
  ...requireOrgMember,
  async (request, response) => {
    const parsed = mediaViewSchema.safeParse(request.body)
    const authUser = getRequestAuthUser(request)
    const orgContext = getRequestOrgContext(request)
    const appRole = parseAppRole(authUser?.appRole)

    if (!parsed.success) {
      sendZodError(response, parsed.error)
      return
    }

    if (!authUser || !orgContext) {
      sendForbidden(response)
      return
    }

    const allowed = await canViewStorageKey({
      storageKey: parsed.data.storageKey,
      userId: authUser.id,
      organizationId: orgContext.organizationId,
      appRole,
    })

    if (!allowed) {
      sendForbidden(response, "Cannot view this file")
      return
    }

    const view = await createPresignedGetUrl(parsed.data.storageKey)
    response.json(view)
  }
)

async function canViewStorageKey(input: {
  storageKey: string
  userId: string
  organizationId: string
  appRole: ReturnType<typeof parseAppRole>
}): Promise<boolean> {
  const orgMemberPrefixes = ["seed/avatars/", "seed/cells/", "avatars/"]
  if (orgMemberPrefixes.some((prefix) => input.storageKey.startsWith(prefix))) {
    return true
  }

  if (input.storageKey.startsWith(`exports/${input.organizationId}/`)) {
    return true
  }

  const photo = await prisma.inspectionPhoto.findFirst({
    where: {
      OR: [
        { storageKey: input.storageKey },
        { thumbnailKey: input.storageKey },
      ],
    },
    include: {
      inspection: { include: { cell: { include: { section: true } } } },
    },
  })

  if (photo) {
    const site = await findOrgSite(
      input.organizationId,
      photo.inspection.cell.section.siteId
    )
    if (!site) {
      return false
    }

    const isOwner = photo.inspection.artisanId === input.userId
    const isSubmitted = photo.inspection.status === "SUBMITTED"

    if (isOwner) {
      return true
    }

    return isSubmitted && canViewSubmittedInspections(input.appRole)
  }

  const breakdown = await prisma.breakdownReport.findFirst({
    where: { photoKeys: { has: input.storageKey } },
    include: { cell: { include: { section: true } } },
  })

  if (!breakdown) {
    return false
  }

  const site = await findOrgSite(
    input.organizationId,
    breakdown.cell.section.siteId
  )
  return Boolean(site)
}
