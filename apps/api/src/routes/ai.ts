import { Router } from "express"

import { prisma } from "../lib/db"
import { getRequestAuthUser } from "../lib/auth-middleware"
import { getRequestOrgContext, requireOrgMember } from "../lib/org-context"
import { sendForbidden, sendZodError } from "../lib/http"
import {
  getOrCreateOrgAiSetting,
  serializeAiSettings,
  updateVectorizationStatus,
} from "../lib/ai-settings"
import { enqueueBatchVectorizeOrg } from "../lib/jobs"
import { aiQueryRateLimit } from "../lib/rate-limit"
import { runAnalysisQuery } from "../mastra/agents/analysis-agent"
import {
  activateAiSchema,
  updateAiSettingsSchema,
  aiQuerySchema,
} from "@repo/domain-ai-analysis/schemas"
import {
  canQueryAi,
  getAllowedAnalysisModels,
  isAllowedAnalysisModel,
  isVectorizationBusy,
} from "@repo/domain-ai-analysis/services"
import { canMutateHierarchy, parseAppRole } from "@repo/domain-users/services"

export const aiRouter: Router = Router()

function requireManagerAccess(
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

  if (!canMutateHierarchy(appRole)) {
    sendForbidden(response, "Insufficient role")
    return null
  }

  return { orgContext, authUser, appRole }
}

aiRouter.get(
  "/api/ai/settings",
  ...requireOrgMember,
  async (request, response) => {
    const access = requireManagerAccess(request, response)
    if (!access) {
      return
    }

    const settings = await getOrCreateOrgAiSetting(
      access.orgContext.organizationId
    )
    response.json({
      settings: serializeAiSettings(settings),
      allowedAnalysisModels: getAllowedAnalysisModels(),
    })
  }
)

aiRouter.put(
  "/api/ai/settings",
  ...requireOrgMember,
  async (request, response) => {
    const parsed = updateAiSettingsSchema.safeParse(request.body)
    if (!parsed.success) {
      sendZodError(response, parsed.error)
      return
    }

    const access = requireManagerAccess(request, response)
    if (!access) {
      return
    }

    const current = await getOrCreateOrgAiSetting(
      access.orgContext.organizationId
    )
    if (isVectorizationBusy(current.vectorizationStatus)) {
      response.status(409).json({
        error: "Conflict",
        message: "Cannot update settings while vectorization is in progress",
      })
      return
    }

    if (
      parsed.data.analysisModel &&
      !isAllowedAnalysisModel(parsed.data.analysisModel)
    ) {
      response.status(400).json({
        error: "ValidationError",
        message: "analysisModel is not in the allowed model list",
      })
      return
    }

    const settings = await prisma.organizationAiSetting.update({
      where: { organizationId: access.orgContext.organizationId },
      data: {
        ...(parsed.data.scheduledAt !== undefined
          ? {
              scheduledAt: parsed.data.scheduledAt
                ? new Date(parsed.data.scheduledAt)
                : null,
            }
          : {}),
        ...(parsed.data.aiEnabled !== undefined
          ? { aiEnabled: parsed.data.aiEnabled }
          : {}),
        ...(parsed.data.analysisModel !== undefined
          ? { analysisModel: parsed.data.analysisModel }
          : {}),
      },
    })

    response.json({
      settings: serializeAiSettings(settings),
      allowedAnalysisModels: getAllowedAnalysisModels(),
    })
  }
)

aiRouter.post(
  "/api/ai/activate",
  ...requireOrgMember,
  async (request, response) => {
    const parsed = activateAiSchema.safeParse(request.body)
    if (!parsed.success) {
      sendZodError(response, parsed.error)
      return
    }

    const access = requireManagerAccess(request, response)
    if (!access) {
      return
    }

    const current = await getOrCreateOrgAiSetting(
      access.orgContext.organizationId
    )
    if (isVectorizationBusy(current.vectorizationStatus)) {
      response.status(409).json({
        error: "Conflict",
        message: "Vectorization is already queued or processing",
      })
      return
    }

    if (parsed.data.mode === "schedule") {
      const scheduledAt = new Date(parsed.data.scheduledAt!)
      await prisma.organizationAiSetting.update({
        where: { organizationId: access.orgContext.organizationId },
        data: {
          vectorizationStatus: "QUEUED",
          scheduledAt,
          vectorizationDone: 0,
          vectorizationTotal: null,
        },
      })
      await enqueueBatchVectorizeOrg(
        { organizationId: access.orgContext.organizationId },
        { startAfter: scheduledAt }
      )
      response.json({ status: "QUEUED" })
      return
    }

    await updateVectorizationStatus(access.orgContext.organizationId, "QUEUED")
    await enqueueBatchVectorizeOrg({
      organizationId: access.orgContext.organizationId,
    })
    response.json({ status: "QUEUED" })
  }
)

aiRouter.post(
  "/api/ai/query",
  ...requireOrgMember,
  aiQueryRateLimit,
  async (request, response) => {
    const parsed = aiQuerySchema.safeParse(request.body)
    if (!parsed.success) {
      sendZodError(response, parsed.error)
      return
    }

    const access = requireManagerAccess(request, response)
    if (!access) {
      return
    }

    const settings = await getOrCreateOrgAiSetting(
      access.orgContext.organizationId
    )
    if (!canQueryAi(settings)) {
      sendForbidden(response, "AI is not enabled for this organization")
      return
    }

    try {
      const result = await runAnalysisQuery({
        organizationId: access.orgContext.organizationId,
        query: parsed.data.query,
        dateFrom: parsed.data.dateFrom,
        dateTo: parsed.data.dateTo,
        sectionId: parsed.data.sectionId,
      })
      response.json(result)
    } catch (error) {
      console.error("[ai/query] failed", error)
      response.status(503).json({
        error: "ServiceUnavailable",
        message: error instanceof Error ? error.message : "AI query failed",
      })
    }
  }
)
