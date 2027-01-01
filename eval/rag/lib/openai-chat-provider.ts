import {
  OpenAIProvider,
  type OpenAIProviderConfig,
  type ProviderResponseWithMeta,
} from "@ikrigel/ragas-lib-typescript"

import { callOpenAiChatCompletions } from "./openai-chat-completion"

export function openAiPrefersCompletionTokens(model: string): boolean {
  const normalized = model.toLowerCase()
  return (
    normalized.startsWith("gpt-5") ||
    normalized.startsWith("o1") ||
    normalized.startsWith("o3") ||
    normalized.startsWith("o4")
  )
}

export class ConmonOpenAIProvider extends OpenAIProvider {
  override async sendRequest(
    prompt: string
  ): Promise<ProviderResponseWithMeta> {
    const startTime = Date.now()
    const systemMessage =
      (this as { systemMessage?: string }).systemMessage ??
      "You are an expert evaluator for RAG (Retrieval-Augmented Generation) systems. Provide accurate and consistent evaluations."

    const content = await callOpenAiChatCompletions({
      apiKey: this.config.apiKey,
      model: this.model,
      systemMessage,
      userPrompt: prompt,
      maxTokens: this.config.maxTokens ?? 1024,
      temperature: this.config.temperature,
      baseUrl: (this as { baseUrl?: string }).baseUrl,
    })

    return {
      content,
      latencyMs: Date.now() - startTime,
      model: this.model,
    }
  }
}

export function createConmonOpenAIProvider(
  config: OpenAIProviderConfig
): ConmonOpenAIProvider {
  return new ConmonOpenAIProvider(config)
}
