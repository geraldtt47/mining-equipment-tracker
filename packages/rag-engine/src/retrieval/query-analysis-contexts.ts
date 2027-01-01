import type { prisma } from "@repo/database"

import type { AnalysisContextSource } from "./analysis-context-source"
import { formatVectorLiteral } from "./format-vector-literal"
import type { RagEmbeddingModel } from "../ports/embedding-model"
import type { AnalysisRetrievalContext } from "../ports/retrieval-context"

type PrismaLike = typeof prisma

export type QueryAnalysisContextsDeps = {
  prisma: PrismaLike
  embeddingModel: RagEmbeddingModel
  context: AnalysisRetrievalContext
}

export type QueryAnalysisContextsOptions = {
  topK?: number
}

const DEFAULT_TOP_K = 5

type InspectionRow = {
  id: string
  cell_number: string
  section_name: string
  inspection_date: Date
  distance: number
}

type KnowledgeRow = {
  id: string
  title: string
  category: string
  body: string
  distance: number
}

function buildInspectionFilterClause(context: AnalysisRetrievalContext): {
  clause: string
  bindValues: unknown[]
} {
  const filters: string[] = []
  const bindValues: unknown[] = []
  let paramIndex = 3

  if (context.sectionId) {
    filters.push(`AND s.id = $${paramIndex}`)
    bindValues.push(context.sectionId)
    paramIndex += 1
  }
  if (context.dateFrom) {
    filters.push(`AND i."inspectionDate" >= $${paramIndex}`)
    bindValues.push(new Date(context.dateFrom))
    paramIndex += 1
  }
  if (context.dateTo) {
    filters.push(`AND i."inspectionDate" <= $${paramIndex}`)
    bindValues.push(new Date(context.dateTo))
  }

  return {
    clause: filters.join("\n            "),
    bindValues,
  }
}

async function queryInspectionRows(
  prismaClient: PrismaLike,
  vectorLiteral: string,
  context: AnalysisRetrievalContext,
  topK: number
): Promise<InspectionRow[]> {
  const { clause, bindValues } = buildInspectionFilterClause(context)

  return prismaClient.$queryRawUnsafe<InspectionRow[]>(
    `
          SELECT
            i.id,
            c."cellNumber" AS cell_number,
            s.name AS section_name,
            i."inspectionDate" AS inspection_date,
            i.embedding <=> $1::vector AS distance
          FROM "Inspection" i
          INNER JOIN "FlotationCell" c ON c.id = i."cellId"
          INNER JOIN "Section" s ON s.id = c."sectionId"
          INNER JOIN "Site" site ON site.id = s."siteId"
          WHERE site."organizationId" = $2
            AND i.status = 'SUBMITTED'
            AND i.embedding IS NOT NULL
            ${clause}
          ORDER BY distance ASC
          LIMIT ${topK}
        `,
    vectorLiteral,
    context.organizationId,
    ...bindValues
  )
}

async function queryKnowledgeRows(
  prismaClient: PrismaLike,
  vectorLiteral: string,
  organizationId: string,
  topK: number
): Promise<KnowledgeRow[]> {
  return prismaClient.$queryRawUnsafe<KnowledgeRow[]>(
    `
          SELECT
            chunk.id,
            chunk.title,
            chunk.category::text AS category,
            chunk.body,
            chunk.embedding <=> $1::vector AS distance
          FROM "AiKnowledgeChunk" chunk
          WHERE chunk."organizationId" = $2
            AND chunk.embedding IS NOT NULL
          ORDER BY distance ASC
          LIMIT ${topK}
        `,
    vectorLiteral,
    organizationId
  )
}

async function mapInspectionRowToSource(
  prismaClient: PrismaLike,
  row: InspectionRow
): Promise<AnalysisContextSource> {
  const inspection = await prismaClient.inspection.findUnique({
    where: { id: row.id },
    include: {
      items: { include: { component: true } },
    },
  })

  const snippet = inspection
    ? inspection.items
        .filter((item) => item.score <= 3)
        .map((item) => `${item.component.name}: score ${item.score}`)
        .join("; ")
    : ""

  return {
    sourceType: "inspection",
    distance: row.distance,
    inspectionId: row.id,
    cellNumber: row.cell_number,
    sectionName: row.section_name,
    inspectionDate: row.inspection_date.toISOString().slice(0, 10),
    snippet: snippet || "No notable damage recorded",
  }
}

function mapKnowledgeRowToSource(row: KnowledgeRow): AnalysisContextSource {
  return {
    sourceType: "knowledge",
    distance: row.distance,
    knowledgeChunkId: row.id,
    title: row.title,
    category: row.category,
    snippet: row.body.slice(0, 400),
  }
}

export async function queryAnalysisContexts(
  deps: QueryAnalysisContextsDeps,
  query: string,
  options: QueryAnalysisContextsOptions = {}
): Promise<AnalysisContextSource[]> {
  const trimmedQuery = query.trim()
  if (!trimmedQuery) {
    return []
  }

  const topK = options.topK ?? DEFAULT_TOP_K
  const { prisma: prismaClient, embeddingModel, context } = deps

  const queryVector = await embeddingModel.embedQuery(trimmedQuery)
  const vectorLiteral = formatVectorLiteral(queryVector)

  const inspectionRows = await queryInspectionRows(
    prismaClient,
    vectorLiteral,
    context,
    topK
  )
  const knowledgeRows = await queryKnowledgeRows(
    prismaClient,
    vectorLiteral,
    context.organizationId,
    topK
  )

  const inspectionSources = await Promise.all(
    inspectionRows.map((row) => mapInspectionRowToSource(prismaClient, row))
  )
  const knowledgeSources = knowledgeRows.map(mapKnowledgeRowToSource)

  const rankedSources = [...inspectionSources, ...knowledgeSources]
  rankedSources.sort((left, right) => left.distance - right.distance)

  return rankedSources.slice(0, topK)
}
