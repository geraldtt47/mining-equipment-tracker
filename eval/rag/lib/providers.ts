import {
  GeminiProvider,
  MockProvider,
  PerplexityProvider,
  type BaseLLMProvider,
} from "@ikrigel/ragas-lib-typescript"

import {
  createConmonOpenAIProvider,
  openAiPrefersCompletionTokens,
} from "./openai-chat-provider"

export type RagEvalProviderName = "openai" | "gemini" | "perplexity" | "mock"
export type RagEvalRole = "judge" | "answer"

const ROLE_ENV: Record<RagEvalRole, string> = {
  judge: "RAG_EVAL_JUDGE_PROVIDER",
  answer: "RAG_EVAL_ANSWER_PROVIDER",
}

const MODEL_ENV: Record<RagEvalRole, string> = {
  judge: "RAG_EVAL_JUDGE_MODEL",
  answer: "RAG_EVAL_ANSWER_MODEL",
}

const API_KEY_ENV: Record<RagEvalProviderName, string | null> = {
  openai: "OPENAI_API_KEY",
  gemini: "GEMINI_API_KEY",
  perplexity: "PERPLEXITY_API_KEY",
  mock: null,
}

function normalizeProviderName(value: string | undefined): RagEvalProviderName {
  const normalized = (value ?? "openai").trim().toLowerCase()
  if (
    normalized === "openai" ||
    normalized === "gemini" ||
    normalized === "perplexity" ||
    normalized === "mock"
  ) {
    return normalized
  }
  throw new Error(
    `Unknown provider "${value}". Use openai, gemini, perplexity, or mock.`
  )
}

export function resolveProviderName(
  role: RagEvalRole,
  cliOverride?: string
): RagEvalProviderName {
  if (cliOverride) {
    return normalizeProviderName(cliOverride)
  }
  return normalizeProviderName(process.env[ROLE_ENV[role]])
}

export function resolveModel(
  role: RagEvalRole,
  providerName: RagEvalProviderName
): string | undefined {
  const explicit = process.env[MODEL_ENV[role]]?.trim()
  if (explicit) {
    return explicit
  }
  if (providerName === "openai") {
    return (
      process.env.AI_DEFAULT_ANALYSIS_MODEL?.trim() ||
      process.env.OPENAI_MODEL?.trim() ||
      undefined
    )
  }
  return undefined
}

function requireProviderApiKey(
  providerName: RagEvalProviderName,
  role: RagEvalRole
): string {
  const apiKeyEnv = API_KEY_ENV[providerName]
  const apiKey = apiKeyEnv ? process.env[apiKeyEnv]?.trim() : ""
  if (!apiKey) {
    throw new Error(
      `${apiKeyEnv} is required for ${role} provider "${providerName}" (env ${ROLE_ENV[role]}).`
    )
  }
  return apiKey
}

function buildProviderBaseConfig(apiKey: string, model: string | undefined) {
  const resolvedModel = model ?? ""
  return {
    apiKey,
    model,
    maxTokens:
      resolvedModel && openAiPrefersCompletionTokens(resolvedModel)
        ? 4096
        : 1024,
  }
}

function instantiateRagEvalProvider(
  providerName: Exclude<RagEvalProviderName, "mock">,
  role: RagEvalRole,
  baseConfig: ReturnType<typeof buildProviderBaseConfig>
): BaseLLMProvider {
  switch (providerName) {
    case "openai":
      return createConmonOpenAIProvider({
        ...baseConfig,
        systemMessage:
          role === "answer"
            ? "You are a ConMon maintenance manager assistant. Reply using only information from the user message."
            : undefined,
      })
    case "gemini":
      return new GeminiProvider(baseConfig)
    case "perplexity":
      return new PerplexityProvider(baseConfig)
    default:
      throw new Error(`Unsupported provider: ${providerName satisfies never}`)
  }
}

export function createRagEvalProvider(
  role: RagEvalRole,
  cliOverride?: string,
  forceMock = false
): BaseLLMProvider {
  const providerName = forceMock
    ? "mock"
    : resolveProviderName(role, cliOverride)
  const model = resolveModel(role, providerName)

  if (providerName === "mock") {
    return new MockProvider({ score: 7.5 })
  }

  const apiKey = requireProviderApiKey(providerName, role)
  const baseConfig = buildProviderBaseConfig(apiKey, model)
  return instantiateRagEvalProvider(providerName, role, baseConfig)
}

export async function validateRagEvalProviders(
  judge: BaseLLMProvider,
  answer: BaseLLMProvider,
  options: { skipAnswerValidation?: boolean } = {}
): Promise<void> {
  await judge.validate()
  if (!options.skipAnswerValidation && answer.name !== "mock") {
    await answer.validate()
  }
}

export function formatProviderBanner(
  judge: BaseLLMProvider,
  answer: BaseLLMProvider
): string {
  return `RAG eval — judge: ${judge.name} (${judge.model}) | answer: ${answer.name} (${answer.model})`
}
