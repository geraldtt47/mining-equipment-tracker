import { createTool } from "@mastra/core/tools"
import { queryAnalysisContexts } from "@repo/rag-engine/retrieval"
import { z } from "zod"

import { ragEvalEmbeddingModel, ragEvalPrisma } from "../../lib/rag-eval-deps"

export type VectorRagContext = {
  organizationId: string
  dateFrom?: string
  dateTo?: string
  sectionId?: string
}

export const vectorRagInputSchema = z.object({
  query: z.string().min(1),
})

const RESULT_LIMIT = 5

export function createVectorRagTool(context: VectorRagContext) {
  return createTool({
    id: "vector_rag",
    description:
      "Semantic search over submitted inspection embeddings and org knowledge chunks (rosters, cell assignments). Use for damage patterns and personnel/assignment context.",
    inputSchema: vectorRagInputSchema,
    execute: async ({ query }) => {
      const sources = await queryAnalysisContexts(
        {
          prisma: ragEvalPrisma,
          embeddingModel: ragEvalEmbeddingModel,
          context,
        },
        query,
        { topK: RESULT_LIMIT }
      )

      return { sources }
    },
  })
}
