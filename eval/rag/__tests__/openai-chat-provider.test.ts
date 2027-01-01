import { describe, expect, test } from "bun:test"

import { openAiPrefersCompletionTokens } from "../lib/openai-chat-provider"

describe("openAiPrefersCompletionTokens", () => {
  test("detects gpt-5 family", () => {
    expect(openAiPrefersCompletionTokens("gpt-5-nano")).toBe(true)
    expect(openAiPrefersCompletionTokens("GPT-5-mini")).toBe(true)
  })

  test("legacy gpt-4o uses max_tokens path", () => {
    expect(openAiPrefersCompletionTokens("gpt-4o-mini")).toBe(false)
  })
})
