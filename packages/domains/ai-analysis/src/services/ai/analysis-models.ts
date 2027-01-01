function readEnv(name: string): string | undefined {
  const nodeEnv = (
    globalThis as { process?: { env?: Record<string, string | undefined> } }
  ).process?.env
  return nodeEnv?.[name]
}

export function getAllowedAnalysisModels(): string[] {
  const raw =
    readEnv("AI_ANALYSIS_MODELS") ?? "gpt-5-nano,gpt-4o-mini,gpt-4.1-nano"
  return raw
    .split(",")
    .map((model: string) => model.trim())
    .filter((model: string) => model.length > 0)
}

export function getDefaultAnalysisModel(): string {
  const defaultModel = readEnv("AI_DEFAULT_ANALYSIS_MODEL") ?? "gpt-5-nano"
  const allowed = getAllowedAnalysisModels()
  if (allowed.includes(defaultModel)) {
    return defaultModel
  }
  return allowed[0] ?? "gpt-5-nano"
}

export function getDefaultEmbeddingModel(): string {
  return readEnv("AI_DEFAULT_EMBEDDING_MODEL") ?? "text-embedding-3-small"
}

export function isAllowedAnalysisModel(model: string): boolean {
  return getAllowedAnalysisModels().includes(model)
}
