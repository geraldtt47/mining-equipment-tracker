import {
  formatContextChunksForEval,
  queryAnalysisContexts,
  type QueryAnalysisContextsDeps,
} from "@repo/rag-engine/retrieval"
import type { RagEmbeddingModel } from "@repo/rag-engine/ports"
import type { BaseLLMProvider } from "@ikrigel/ragas-lib-typescript"

import type { ConmonGoldenEntry } from "./load-dataset"
import { generateRagAnswer } from "./generate-rag-answer"
import type { RagEvalProviderName } from "./providers"
const ANSWER_PROMPT = `You are a ConMon maintenance manager assistant. Answer the question using ONLY the inspection and knowledge excerpts below.
If the excerpts do not contain enough information, say you need more data from the plant team and do not invent facts.

Question:
{question}

Retrieved excerpts:
{contexts}

Manager-ready answer:`

export type CollectedSample = {
  ragAnswer: string
  contexts: string[]
}

export type CollectSampleOptions = {
  topK: number
  retrievalOnly: boolean
  mock: boolean
  generateAnswer: boolean
}

type RagEvalPrismaClient = QueryAnalysisContextsDeps["prisma"]

function formatContexts(chunks: string[]): string {
  return chunks.map((text, index) => `[${index + 1}] ${text}`).join("\n\n")
}

function collectMockSample(entry: ConmonGoldenEntry): CollectedSample {
  const ragAnswer = entry.ragAnswer?.trim() || entry.expectedAnswer
  const mockContexts = entry.metadata?.mockContexts
  const contexts = Array.isArray(mockContexts)
    ? mockContexts.map(String)
    : [`Mock context for: ${entry.question}`]
  return { ragAnswer, contexts }
}

async function generateAnswerFromContexts(
  entry: ConmonGoldenEntry,
  contexts: string[],
  deps: {
    answerProvider: BaseLLMProvider
    answerProviderName: RagEvalProviderName
    answerModelId: string
  }
): Promise<string> {
  if (contexts.length === 0) {
    return "I could not find relevant inspection or knowledge excerpts. A manager will need to review plant records for this question."
  }
  const prompt = ANSWER_PROMPT.replace("{question}", entry.question).replace(
    "{contexts}",
    formatContexts(contexts)
  )
  return generateRagAnswer(prompt, {
    providerName: deps.answerProviderName,
    modelId: deps.answerModelId,
    llmProvider: deps.answerProvider,
  })
}

export async function collectSample(
  entry: ConmonGoldenEntry,
  deps: {
    organizationId: string
    prisma: RagEvalPrismaClient
    embeddingModel: RagEmbeddingModel
    answerProvider: BaseLLMProvider
    answerProviderName: RagEvalProviderName
    answerModelId: string
  },
  options: CollectSampleOptions
): Promise<CollectedSample> {
  if (options.mock) {
    return collectMockSample(entry)
  }

  const sources = await queryAnalysisContexts(
    {
      prisma: deps.prisma,
      embeddingModel: deps.embeddingModel,
      context: {
        organizationId: deps.organizationId,
        dateFrom: entry.dateFrom,
        dateTo: entry.dateTo,
        sectionId: entry.sectionId,
      },
    },
    entry.question,
    { topK: options.topK }
  )
  const contexts = formatContextChunksForEval(sources).filter(
    (text) => text.length > 0
  )

  if (entry.ragAnswer?.trim()) {
    return { ragAnswer: entry.ragAnswer.trim(), contexts }
  }

  if (options.retrievalOnly || !options.generateAnswer) {
    return {
      ragAnswer: "(retrieval-only eval — answer not generated)",
      contexts,
    }
  }

  const ragAnswer = await generateAnswerFromContexts(entry, contexts, {
    answerProvider: deps.answerProvider,
    answerProviderName: deps.answerProviderName,
    answerModelId: deps.answerModelId,
  })
  return { ragAnswer, contexts }
}
