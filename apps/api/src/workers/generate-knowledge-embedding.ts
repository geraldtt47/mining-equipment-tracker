import { createOpenAI } from "@ai-sdk/openai"
import { embed } from "ai"

import { prisma } from "../lib/db"
import { getOrCreateOrgAiSetting } from "../lib/ai-settings"
import {
  knowledgeChunkHasEmbedding,
  writeKnowledgeChunkEmbedding,
} from "../lib/embedding"

async function getEmbeddingModelForOrganization(organizationId: string) {
  const settings = await getOrCreateOrgAiSetting(organizationId)
  const apiKey = process.env.OPENAI_API_KEY

  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is required for embedding generation")
  }

  const openai = createOpenAI({ apiKey })
  return openai.embedding(settings.embeddingModel)
}

export async function generateKnowledgeChunkEmbedding(chunkId: string): Promise<void> {
  const chunk = await prisma.aiKnowledgeChunk.findUnique({
    where: { id: chunkId },
  })

  if (!chunk) {
    throw new Error(`Knowledge chunk not found: ${chunkId}`)
  }

  if (await knowledgeChunkHasEmbedding(chunkId)) {
    return
  }

  const model = await getEmbeddingModelForOrganization(chunk.organizationId)
  const embeddingText = `${chunk.title}\n\n${chunk.body}`
  const result = await embed({
    model,
    value: embeddingText,
  })

  await writeKnowledgeChunkEmbedding(chunkId, result.embedding)
}

export async function generateKnowledgeEmbedding(payload: {
  chunkId: string
}): Promise<void> {
  await generateKnowledgeChunkEmbedding(payload.chunkId)
}
