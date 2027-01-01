import { describe, expect, test } from "bun:test"

import { parseRunArgs } from "../lib/cli-args"

describe("parseRunArgs", () => {
  test("parses inline provider flags", () => {
    const args = parseRunArgs([
      "--judge-provider=gemini",
      "--answer-provider=openai",
    ])
    expect(args.judgeProvider).toBe("gemini")
    expect(args.answerProvider).toBe("openai")
  })

  test("parses space-separated provider flags", () => {
    const args = parseRunArgs(["--judge-provider", "perplexity"])
    expect(args.judgeProvider).toBe("perplexity")
  })
})
