import { openAiPrefersCompletionTokens } from "./openai-chat-provider"

export type OpenAiChatCompletionInput = {
  apiKey: string
  model: string
  userPrompt: string
  systemMessage?: string
  maxTokens?: number
  temperature?: number
  baseUrl?: string
}

type ChatCompletionResponse = {
  error?: { message?: string }
  choices?: Array<{
    message?: { content?: string | null }
    finish_reason?: string
  }>
  usage?: { prompt_tokens?: number; completion_tokens?: number }
  model?: string
}

function buildChatMessages(
  input: OpenAiChatCompletionInput
): Array<{ role: "system" | "user"; content: string }> {
  const messages: Array<{ role: "system" | "user"; content: string }> = []
  if (input.systemMessage?.trim()) {
    messages.push({ role: "system", content: input.systemMessage.trim() })
  }
  messages.push({ role: "user", content: input.userPrompt })
  return messages
}

function buildChatCompletionBody(
  input: OpenAiChatCompletionInput
): Record<string, unknown> {
  const body: Record<string, unknown> = {
    model: input.model,
    messages: buildChatMessages(input),
  }

  const prefersCompletionTokens = openAiPrefersCompletionTokens(input.model)
  const maxOut = input.maxTokens

  if (prefersCompletionTokens) {
    body.temperature = input.temperature ?? 1
    if (maxOut !== undefined) {
      body.max_completion_tokens = maxOut
    }
  } else {
    body.max_tokens = maxOut ?? 1024
    body.temperature = input.temperature ?? 0.3
  }

  return body
}

function assertChatCompletionOk(
  data: ChatCompletionResponse,
  response: Response
): void {
  if (!response.ok || data.error) {
    throw new Error(
      `OpenAI API error: ${data.error?.message || `HTTP ${response.status}`}`
    )
  }
}

function readFirstChoiceContent(
  data: ChatCompletionResponse,
  model: string
): string {
  const choice = data.choices?.[0]
  const content = (choice?.message?.content ?? "").trim()
  if (content) {
    return content
  }

  const finishReason = choice?.finish_reason ?? "unknown"
  throw new Error(
    `OpenAI API returned empty message content (model=${model}, finish_reason=${finishReason}).`
  )
}

export async function callOpenAiChatCompletions(
  input: OpenAiChatCompletionInput
): Promise<string> {
  const baseUrl = input.baseUrl ?? "https://api.openai.com/v1"
  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${input.apiKey}`,
    },
    body: JSON.stringify(buildChatCompletionBody(input)),
  })

  const data = (await response.json()) as ChatCompletionResponse
  assertChatCompletionOk(data, response)
  return readFirstChoiceContent(data, input.model)
}
