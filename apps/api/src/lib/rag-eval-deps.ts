import { createOpenAI } from "@ai-sdk/openai"
import { embed } from "ai"

import type { RagEmbeddingModel } from "@repo/rag-engine/ports"
import { prisma } from "./db"
import { ensureOrganization } from "../../scripts/lib/seed-users"

function createEmbeddingModel() {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is required for RAG eval embeddings")
  }

  const openai = createOpenAI({ apiKey })
  return openai.embedding(
    process.env.EMBEDDING_MODEL ?? "text-embedding-3-small"
  )
}

export const ragEvalEmbeddingModel: RagEmbeddingModel = {
  async embedQuery(text: string): Promise<number[]> {
    const model = createEmbeddingModel()
    const embedded = await embed({
      model,
      value: text,
    })
    return embedded.embedding
  },
}

export const ragEvalPrisma = prisma

export async function resolveRagEvalOrganizationId(): Promise<string> {
  const override = process.env.RAG_EVAL_ORGANIZATION_ID?.trim()
  if (override) {
    return override
  }
  const organization = await ensureOrganization()
  return organization.id
}
