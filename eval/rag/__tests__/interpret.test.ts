import { describe, expect, test } from "bun:test"
import type { EvaluationResults } from "@ikrigel/ragas-lib-typescript"

import { interpretResults } from "../lib/interpret"

const fixtureResults: EvaluationResults = {
  overallScore: 6.2,
  metadata: {
    timestamp: new Date().toISOString(),
    provider: "openai",
    model: "gpt-test",
    metricsUsed: ["faithfulness", "relevance"],
    totalQuestions: 2,
    evaluationDurationMs: 100,
  },
  metrics: {
    faithfulness: 7,
    relevance: 5.5,
  },
  perQuestion: [
    {
      question: "Q1",
      answer: "A1",
      expectedAnswer: "E1",
      scores: { faithfulness: 7, relevance: 5 },
      explanations: {},
      overallScore: 6,
    },
    {
      question: "Q2",
      answer: "A2",
      expectedAnswer: "E2",
      scores: { faithfulness: 7, relevance: 6 },
      explanations: {},
      overallScore: 6.5,
    },
  ],
  statistics: {
    mean: 6.25,
    median: 6.25,
    stdDev: 0.25,
    min: 6,
    max: 6.5,
    passedThresholdPercentage: 0,
  },
}

describe("interpretResults", () => {
  test("narrative mentions weakest metric", () => {
    const interpretation = interpretResults(fixtureResults, 7, {
      judgeProvider: "openai",
      judgeModel: "gpt-test",
      answerProvider: "openai",
      answerModel: "gpt-test",
      retrievalOnly: false,
      mock: false,
    })

    expect(interpretation.weakestMetric?.name).toBe("relevance")
    expect(interpretation.narrative).toContain("relevance")
    expect(interpretation.passed).toBe(false)
  })
})
