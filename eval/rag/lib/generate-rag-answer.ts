import type { BaseLLMProvider } from "@ikrigel/ragas-lib-typescript"

import { callOpenAiChatCompletions } from "./openai-chat-completion"
import type { RagEvalProviderName } from "./providers"

const ANSWER_SYSTEM =
  "You are a ConMon maintenance manager assistant. Reply using only information from the user message. Be concise and factual."

export type GenerateRagAnswerOptions = {
  providerName: RagEvalProviderName
  modelId: string
  llmProvider: BaseLLMProvider
}

function normalizeOpenAiModelId(modelId: string): string {
  return modelId.replace(/^openai\//, "").trim()
}

export async function generateRagAnswer(
  prompt: string,
  options: GenerateRagAnswerOptions
): Promise<string> {
  if (options.providerName === "openai") {
    const apiKey = process.env.OPENAI_API_KEY?.trim()
    if (!apiKey) {
      throw new Error(
        "OPENAI_API_KEY is required for OpenAI answer generation."
      )
    }

    const modelId = normalizeOpenAiModelId(options.modelId)
    const text = await callOpenAiChatCompletions({
      apiKey,
      model: modelId,
      systemMessage: ANSWER_SYSTEM,
      userPrompt: prompt,
    })
    if (text.length > 0) {
      return text
    }
  }

  const text = (await options.llmProvider.sendPrompt(prompt)).trim()
  if (text.length > 0) {
    return text
  }

  throw new Error(
    `Answer model returned empty text (provider=${options.providerName}, model=${options.modelId}). ` +
      "Set RAG_EVAL_ANSWER_MODEL=gpt-4o-mini or check OPENAI_API_KEY and retrieval."
  )
}
