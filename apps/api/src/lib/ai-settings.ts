import type { OrganizationAiSetting } from "@repo/database"

import { prisma } from "./db"
import { VectorizationStatus } from "@repo/domain-ai-analysis/schemas"
import {
  getDefaultAnalysisModel,
  getDefaultEmbeddingModel,
} from "@repo/domain-ai-analysis/services"

export function serializeAiSettings(settings: {
  aiEnabled: boolean
  analysisModel: string
  embeddingModel: string
  vectorizationStatus: VectorizationStatus
  vectorizationDone: number
  vectorizationTotal: number | null
  lastVectorizedAt: Date | null
  scheduledAt: Date | null
}) {
  return {
    aiEnabled: settings.aiEnabled,
    analysisModel: settings.analysisModel,
    embeddingModel: settings.embeddingModel,
    vectorizationStatus: settings.vectorizationStatus,
    vectorizationDone: settings.vectorizationDone,
    vectorizationTotal: settings.vectorizationTotal,
    lastVectorizedAt: settings.lastVectorizedAt?.toISOString() ?? null,
    scheduledAt: settings.scheduledAt?.toISOString() ?? null,
  }
}

export async function getOrCreateOrgAiSetting(
  organizationId: string
): Promise<OrganizationAiSetting> {
  const existing = await prisma.organizationAiSetting.findUnique({
    where: { organizationId },
  })

  if (existing) {
    return existing
  }

  return prisma.organizationAiSetting.create({
    data: {
      organizationId,
      aiEnabled: true,
      analysisModel: getDefaultAnalysisModel(),
      embeddingModel: getDefaultEmbeddingModel(),
      vectorizationStatus: "IDLE",
      vectorizationDone: 0,
    },
  })
}

export async function isAiEnabled(organizationId: string): Promise<boolean> {
  const settings = await getOrCreateOrgAiSetting(organizationId)
  return settings.aiEnabled
}

export async function updateVectorizationStatus(
  organizationId: string,
  vectorizationStatus: VectorizationStatus
): Promise<OrganizationAiSetting> {
  await getOrCreateOrgAiSetting(organizationId)
  return prisma.organizationAiSetting.update({
    where: { organizationId },
    data: { vectorizationStatus },
  })
}

export async function resetVectorizationProgress(
  organizationId: string,
  total: number
): Promise<OrganizationAiSetting> {
  await getOrCreateOrgAiSetting(organizationId)
  return prisma.organizationAiSetting.update({
    where: { organizationId },
    data: {
      vectorizationDone: 0,
      vectorizationTotal: total,
    },
  })
}

export async function incrementVectorizationProgress(
  organizationId: string,
  done: number
): Promise<void> {
  await prisma.organizationAiSetting.update({
    where: { organizationId },
    data: { vectorizationDone: done },
  })
}

export async function completeVectorization(
  organizationId: string
): Promise<OrganizationAiSetting> {
  const current = await getOrCreateOrgAiSetting(organizationId)
  return prisma.organizationAiSetting.update({
    where: { organizationId },
    data: {
      vectorizationStatus: "IDLE",
      lastVectorizedAt: new Date(),
      scheduledAt: null,
      vectorizationDone:
        current.vectorizationTotal ?? current.vectorizationDone,
      aiEnabled: current.aiEnabled,
    },
  })
}

export async function failVectorization(
  organizationId: string
): Promise<OrganizationAiSetting> {
  await getOrCreateOrgAiSetting(organizationId)
  return prisma.organizationAiSetting.update({
    where: { organizationId },
    data: {
      vectorizationStatus: "IDLE",
      vectorizationDone: 0,
      vectorizationTotal: null,
    },
  })
}
