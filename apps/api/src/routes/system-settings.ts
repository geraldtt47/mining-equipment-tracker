import { Router } from "express"

import { prisma } from "../lib/db"
import { getRequestAuthUser } from "../lib/auth-middleware"
import { getRequestOrgContext, requireOrgMember } from "../lib/org-context"
import { sendForbidden, sendZodError } from "../lib/http"
import { serializeTimestamps } from "../lib/serialize"
import {
  getOrCreateOrgAiSetting,
  serializeAiSettings,
} from "../lib/ai-settings"
import { refreshStorageQuotaStatus } from "../lib/storage-quota"
import { createPresignedPutUrl } from "../lib/minio"
import {
  exportLogoPresignSchema,
  updateOrganizationSettingsSchema,
} from "@repo/domain-users/schemas"
import {
  parseAppRole,
  parseOrganizationMetadata,
  serializeOrganizationMetadata,
} from "@repo/domain-users/services"

export const systemSettingsRouter: Router = Router()

function requireAdminAccess(
  request: Parameters<typeof getRequestOrgContext>[0],
  response: Parameters<typeof sendForbidden>[0]
) {
  const orgContext = getRequestOrgContext(request)
  const authUser = getRequestAuthUser(request)
  const appRole = parseAppRole(authUser?.appRole)

  if (!orgContext || !authUser) {
    sendForbidden(response)
    return null
  }

  if (appRole !== "ADMIN") {
    sendForbidden(response, "Insufficient role")
    return null
  }

  return { orgContext, authUser }
}

function serializeOrganizationSettings(organization: {
  id: string
  name: string
  slug: string
  metadata: string | null
  createdAt: Date
  updatedAt: Date
}) {
  const metadata = parseOrganizationMetadata(organization.metadata)

  return {
    id: organization.id,
    name: organization.name,
    slug: organization.slug,
    timezone: metadata.timezone,
    ...serializeTimestamps(organization),
  }
}

function buildPlatformConfig() {
  return {
    databaseProvider: "postgres" as const,
    powersyncUrl: process.env.POWERSYNC_URL ?? "http://localhost:8080",
    powersyncJwtConfigured: Boolean(process.env.POWERSYNC_JWT_PRIVATE_KEY_B64),
    clientOrigin: process.env.CLIENT_ORIGIN ?? "http://localhost:5173",
  }
}

function serializeExportSettings(
  metadata: ReturnType<typeof parseOrganizationMetadata>
) {
  return {
    exportLogoStorageKey: metadata.exportLogoStorageKey,
  }
}

function getExportLogoExtension(contentType: string): string {
  switch (contentType) {
    case "image/jpeg":
      return "jpg"
    case "image/webp":
      return "webp"
    case "image/svg+xml":
      return "svg"
    default:
      return "png"
  }
}

function buildExportLogoStorageKey(
  organizationId: string,
  contentType: string
): string {
  return `exports/${organizationId}/logo.${getExportLogoExtension(contentType)}`
}

systemSettingsRouter.get(
  "/api/settings/system",
  ...requireOrgMember,
  async (request, response) => {
    const access = requireAdminAccess(request, response)
    if (!access) {
      return
    }

    const organization = await prisma.organization.findUniqueOrThrow({
      where: { id: access.orgContext.organizationId },
    })

    const [
      memberCount,
      siteCount,
      activeSiteCount,
      pendingInvitations,
      aiSetting,
    ] = await Promise.all([
      prisma.member.count({
        where: { organizationId: access.orgContext.organizationId },
      }),
      prisma.site.count({
        where: { organizationId: access.orgContext.organizationId },
      }),
      prisma.site.count({
        where: {
          organizationId: access.orgContext.organizationId,
          archivedAt: null,
        },
      }),
      prisma.invitation.count({
        where: {
          organizationId: access.orgContext.organizationId,
          status: "pending",
        },
      }),
      getOrCreateOrgAiSetting(access.orgContext.organizationId),
    ])

    const serializedAi = serializeAiSettings(aiSetting)
    const storageStatus = await refreshStorageQuotaStatus()
    const metadata = parseOrganizationMetadata(organization.metadata)

    response.json({
      organization: serializeOrganizationSettings(organization),
      exports: serializeExportSettings(metadata),
      platform: buildPlatformConfig(),
      counts: {
        members: memberCount,
        sites: siteCount,
        activeSites: activeSiteCount,
        pendingInvitations,
      },
      features: {
        aiEnabled: serializedAi.aiEnabled,
        vectorizationStatus: serializedAi.vectorizationStatus,
      },
      storage: storageStatus
        ? {
            usedBytes: storageStatus.usedBytes,
            quotaBytes: storageStatus.quotaBytes,
            usagePercent: storageStatus.usagePercent,
            warningThresholdPercent: storageStatus.warningThresholdPercent,
            isWarning: storageStatus.isWarning,
            isExceeded: storageStatus.isExceeded,
            checkedAt: storageStatus.checkedAt,
          }
        : null,
    })
  }
)

systemSettingsRouter.put(
  "/api/settings/system",
  ...requireOrgMember,
  async (request, response) => {
    const parsed = updateOrganizationSettingsSchema.safeParse(request.body)
    if (!parsed.success) {
      sendZodError(response, parsed.error)
      return
    }

    const access = requireAdminAccess(request, response)
    if (!access) {
      return
    }

    const currentOrganization = await prisma.organization.findUniqueOrThrow({
      where: { id: access.orgContext.organizationId },
    })

    const currentMetadata = parseOrganizationMetadata(
      currentOrganization.metadata
    )
    const nextMetadata = {
      ...currentMetadata,
      ...(parsed.data.timezone !== undefined
        ? { timezone: parsed.data.timezone }
        : {}),
      ...(parsed.data.exportLogoStorageKey !== undefined
        ? { exportLogoStorageKey: parsed.data.exportLogoStorageKey }
        : {}),
      ...(parsed.data.requireBeforePhoto !== undefined ||
      parsed.data.requireAfterPhoto !== undefined
        ? {
            inspectionEvidence: {
              ...currentMetadata.inspectionEvidence,
              ...(parsed.data.requireBeforePhoto !== undefined
                ? { requireBeforePhoto: parsed.data.requireBeforePhoto }
                : {}),
              ...(parsed.data.requireAfterPhoto !== undefined
                ? { requireAfterPhoto: parsed.data.requireAfterPhoto }
                : {}),
            },
          }
        : {}),
    }

    const organization = await prisma.organization.update({
      where: { id: access.orgContext.organizationId },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.timezone !== undefined ||
        parsed.data.requireBeforePhoto !== undefined ||
        parsed.data.requireAfterPhoto !== undefined ||
        parsed.data.exportLogoStorageKey !== undefined
          ? { metadata: serializeOrganizationMetadata(nextMetadata) }
          : {}),
      },
    })

    response.json({
      organization: serializeOrganizationSettings(organization),
      exports: serializeExportSettings(nextMetadata),
    })
  }
)

systemSettingsRouter.get(
  "/api/settings/inspection-evidence",
  ...requireOrgMember,
  async (request, response) => {
    const orgContext = getRequestOrgContext(request)
    if (!orgContext) {
      sendForbidden(response)
      return
    }

    const organization = await prisma.organization.findUniqueOrThrow({
      where: { id: orgContext.organizationId },
    })

    const metadata = parseOrganizationMetadata(organization.metadata)
    response.json(metadata.inspectionEvidence)
  }
)

systemSettingsRouter.get(
  "/api/settings/exports",
  ...requireOrgMember,
  async (request, response) => {
    const orgContext = getRequestOrgContext(request)
    if (!orgContext) {
      sendForbidden(response)
      return
    }

    const organization = await prisma.organization.findUniqueOrThrow({
      where: { id: orgContext.organizationId },
    })

    const metadata = parseOrganizationMetadata(organization.metadata)
    response.json(serializeExportSettings(metadata))
  }
)

systemSettingsRouter.post(
  "/api/settings/export-logo/presign",
  ...requireOrgMember,
  async (request, response) => {
    const parsed = exportLogoPresignSchema.safeParse(request.body)
    if (!parsed.success) {
      sendZodError(response, parsed.error)
      return
    }

    const access = requireAdminAccess(request, response)
    if (!access) {
      return
    }

    const storageKey = buildExportLogoStorageKey(
      access.orgContext.organizationId,
      parsed.data.contentType
    )
    const presign = await createPresignedPutUrl(
      storageKey,
      parsed.data.contentType
    )
    response.json(presign)
  }
)
