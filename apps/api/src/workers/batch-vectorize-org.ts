import { prisma } from "../lib/db"
import {
  completeVectorization,
  failVectorization,
  incrementVectorizationProgress,
  resetVectorizationProgress,
  updateVectorizationStatus,
} from "../lib/ai-settings"
import { generateInspectionEmbedding } from "./generate-embedding"
import { generateKnowledgeChunkEmbedding } from "./generate-knowledge-embedding"

const BATCH_CHUNK_SIZE = 25

async function listPendingInspectionIds(organizationId: string): Promise<string[]> {
  const rows = await prisma.$queryRawUnsafe<Array<{ id: string }>>(
    `
      SELECT i.id
      FROM "Inspection" i
      INNER JOIN "FlotationCell" c ON c.id = i."cellId"
      INNER JOIN "Section" s ON s.id = c."sectionId"
      INNER JOIN "Site" site ON site.id = s."siteId"
      WHERE site."organizationId" = $1
        AND i.status = 'SUBMITTED'
        AND i.embedding IS NULL
      ORDER BY i."inspectionDate" ASC
    `,
    organizationId
  )

  return rows.map((row) => row.id)
}

async function listPendingKnowledgeChunkIds(organizationId: string): Promise<string[]> {
  const rows = await prisma.$queryRawUnsafe<Array<{ id: string }>>(
    `
      SELECT id
      FROM "AiKnowledgeChunk"
      WHERE "organizationId" = $1
        AND embedding IS NULL
      ORDER BY "createdAt" ASC
    `,
    organizationId
  )

  return rows.map((row) => row.id)
}

export async function batchVectorizeOrg(payload: {
  organizationId: string
}): Promise<void> {
  const { organizationId } = payload

  try {
    await updateVectorizationStatus(organizationId, "PROCESSING")

    const inspectionIds = await listPendingInspectionIds(organizationId)
    const knowledgeChunkIds = await listPendingKnowledgeChunkIds(organizationId)
    const totalItems = inspectionIds.length + knowledgeChunkIds.length
    await resetVectorizationProgress(organizationId, totalItems)

    let processedCount = 0

    for (let index = 0; index < inspectionIds.length; index += BATCH_CHUNK_SIZE) {
      const chunk = inspectionIds.slice(index, index + BATCH_CHUNK_SIZE)

      for (const inspectionId of chunk) {
        await generateInspectionEmbedding(inspectionId)
        processedCount += 1
        await incrementVectorizationProgress(organizationId, processedCount)
      }
    }

    for (let index = 0; index < knowledgeChunkIds.length; index += BATCH_CHUNK_SIZE) {
      const chunk = knowledgeChunkIds.slice(index, index + BATCH_CHUNK_SIZE)

      for (const chunkId of chunk) {
        await generateKnowledgeChunkEmbedding(chunkId)
        processedCount += 1
        await incrementVectorizationProgress(organizationId, processedCount)
      }
    }

    await completeVectorization(organizationId)
  } catch (error) {
    console.error("[batch-vectorize-org] failed", error)
    await failVectorization(organizationId)
    throw error
  }
}
