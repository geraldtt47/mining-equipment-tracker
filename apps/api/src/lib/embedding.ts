export function formatVectorLiteral(vector: number[]): string {
  return `[${vector.join(",")}]`
}

export async function writeInspectionEmbedding(
  inspectionId: string,
  vector: number[]
): Promise<void> {
  const { prisma } = await import("./db")
  const literal = formatVectorLiteral(vector)

  await prisma.$executeRawUnsafe(
    `UPDATE "Inspection" SET embedding = $1::vector WHERE id = $2`,
    literal,
    inspectionId
  )
}

export async function inspectionHasEmbedding(inspectionId: string): Promise<boolean> {
  const { prisma } = await import("./db")
  const rows = await prisma.$queryRawUnsafe<Array<{ has_embedding: boolean }>>(
    `SELECT embedding IS NOT NULL AS has_embedding FROM "Inspection" WHERE id = $1`,
    inspectionId
  )

  return rows[0]?.has_embedding === true
}

export async function writeKnowledgeChunkEmbedding(
  chunkId: string,
  vector: number[]
): Promise<void> {
  const { prisma } = await import("./db")
  const literal = formatVectorLiteral(vector)

  await prisma.$executeRawUnsafe(
    `UPDATE "AiKnowledgeChunk" SET embedding = $1::vector WHERE id = $2`,
    literal,
    chunkId
  )
}

export async function knowledgeChunkHasEmbedding(chunkId: string): Promise<boolean> {
  const { prisma } = await import("./db")
  const rows = await prisma.$queryRawUnsafe<Array<{ has_embedding: boolean }>>(
    `SELECT embedding IS NOT NULL AS has_embedding FROM "AiKnowledgeChunk" WHERE id = $1`,
    chunkId
  )

  return rows[0]?.has_embedding === true
}

export async function clearOrganizationEmbeddings(organizationId: string): Promise<void> {
  const { prisma } = await import("./db")
  await prisma.$executeRawUnsafe(
    `
      UPDATE "Inspection" i
      SET embedding = NULL
      FROM "FlotationCell" c
      INNER JOIN "Section" s ON s.id = c."sectionId"
      INNER JOIN "Site" site ON site.id = s."siteId"
      WHERE i."cellId" = c.id
        AND site."organizationId" = $1
    `,
    organizationId
  )
  await prisma.$executeRawUnsafe(
    `UPDATE "AiKnowledgeChunk" SET embedding = NULL WHERE "organizationId" = $1`,
    organizationId
  )
}

