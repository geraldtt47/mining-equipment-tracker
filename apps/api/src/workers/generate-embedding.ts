import { createOpenAI } from "@ai-sdk/openai"
import { embed } from "ai"

import { prisma } from "../lib/db"
import { getOrCreateOrgAiSetting } from "../lib/ai-settings"
import {
  inspectionHasEmbedding,
  writeInspectionEmbedding,
} from "../lib/embedding"
import { buildInspectionEmbeddingText } from "@repo/domain-ai-analysis/services"

async function getEmbeddingModelForInspection(inspectionId: string) {
  const inspection = await prisma.inspection.findUnique({
    where: { id: inspectionId },
    include: {
      cell: {
        include: {
          section: {
            include: { site: true },
          },
        },
      },
    },
  })

  if (!inspection) {
    throw new Error(`Inspection not found: ${inspectionId}`)
  }

  const settings = await getOrCreateOrgAiSetting(
    inspection.cell.section.site.organizationId
  )
  const apiKey = process.env.OPENAI_API_KEY

  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is required for embedding generation")
  }

  const openai = createOpenAI({ apiKey })
  return openai.embedding(settings.embeddingModel)
}

export async function generateInspectionEmbedding(
  inspectionId: string
): Promise<void> {
  const inspection = await prisma.inspection.findUnique({
    where: { id: inspectionId },
    include: {
      artisan: true,
      items: { include: { component: true } },
      cell: {
        include: {
          section: {
            include: {
              site: true,
            },
          },
        },
      },
    },
  })

  if (!inspection || inspection.status !== "SUBMITTED") {
    return
  }

  if (await inspectionHasEmbedding(inspectionId)) {
    return
  }

  const managerAssignment = await prisma.userSiteAssignment.findFirst({
    where: {
      siteId: inspection.cell.section.site.id,
      sectionId: null,
      cellId: null,
      user: { appRole: "MANAGER" },
    },
    include: { user: { select: { name: true, email: true } } },
  })

  const embeddingText = buildInspectionEmbeddingText({
    inspectionDate: inspection.inspectionDate,
    status: inspection.status,
    artisan: { name: inspection.artisan.name, email: inspection.artisan.email },
    manager: managerAssignment
      ? {
          name: managerAssignment.user.name,
          email: managerAssignment.user.email,
        }
      : null,
    cell: {
      cellNumber: inspection.cell.cellNumber,
      cellType: inspection.cell.cellType,
      section: {
        name: inspection.cell.section.name,
        site: {
          name: inspection.cell.section.site.name,
          slug: inspection.cell.section.site.slug,
        },
      },
    },
    items: inspection.items.map((item) => ({
      score: item.score,
      damageNotes: item.damageNotes,
      component: { name: item.component.name },
    })),
  })
  const model = await getEmbeddingModelForInspection(inspectionId)
  const result = await embed({
    model,
    value: embeddingText,
  })

  await writeInspectionEmbedding(inspectionId, result.embedding)
}

export async function generateEmbedding(payload: {
  inspectionId: string
}): Promise<void> {
  await generateInspectionEmbedding(payload.inspectionId)
}
