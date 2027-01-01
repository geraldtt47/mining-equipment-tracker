const CI_PLACEHOLDER_OPENAI_KEYS = new Set(["sk-test-ci-dummy"])

/** True when E2E should call the live OpenAI-backed /api/ai/query journey. */
export function isLiveOpenAiConfigured(): boolean {
  const apiKey = process.env.OPENAI_API_KEY?.trim()
  if (!apiKey) {
    return false
  }

  return !CI_PLACEHOLDER_OPENAI_KEYS.has(apiKey)
}
