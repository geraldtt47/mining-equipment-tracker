import fs from "node:fs/promises"
import { describe, expect, test } from "bun:test"
import type { EvaluationResults } from "@ikrigel/ragas-lib-typescript"

import { interpretResults } from "../lib/interpret"
import { generateAllReports } from "../lib/reports"

const fixtureResults: EvaluationResults = {
  overallScore: 8,
  metadata: {
    timestamp: new Date().toISOString(),
    provider: "mock",
    model: "mock-model",
    metricsUsed: ["faithfulness"],
    totalQuestions: 1,
    evaluationDurationMs: 50,
  },
  metrics: { faithfulness: 8 },
  perQuestion: [
    {
      question: "Test?",
      answer: "Yes",
      expectedAnswer: "Yes",
      scores: { faithfulness: 8 },
      explanations: { faithfulness: "ok" },
      overallScore: 8,
    },
  ],
  statistics: {
    mean: 8,
    median: 8,
    stdDev: 0,
    min: 8,
    max: 8,
    passedThresholdPercentage: 100,
  },
}

describe("generateAllReports", () => {
  test("writes json csv and html artifacts", async () => {
    const interpretation = interpretResults(fixtureResults, 7, {
      judgeProvider: "mock",
      judgeModel: "mock-model",
      answerProvider: "mock",
      answerModel: "mock-model",
      retrievalOnly: false,
      mock: true,
    })

    const paths = await generateAllReports(fixtureResults, interpretation, {
      judgeProvider: "mock",
      judgeModel: "mock-model",
      answerProvider: "mock",
      answerModel: "mock-model",
      retrievalOnly: false,
      mock: true,
    })

    expect(paths.reportHtml.endsWith("report.html")).toBe(true)
    const html = await fs.readFile(paths.reportHtml, "utf-8")
    const csv = await fs.readFile(paths.reportCsv, "utf-8")
    expect(html).toContain("ConMon Manager AI RAG Evaluation")
    expect(csv).toContain("faithfulness")
  })
})
