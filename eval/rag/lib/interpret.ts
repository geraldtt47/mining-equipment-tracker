import type { EvaluationResults } from "@ikrigel/ragas-lib-typescript"

import { METRIC_GLOSSARY, type RagMetricName } from "./metrics"

export type RunConfigSummary = {
  judgeProvider: string
  judgeModel: string
  answerProvider: string
  answerModel: string
  retrievalOnly: boolean
  mock: boolean
}

export type Interpretation = {
  headline: string
  passed: boolean
  passThreshold: number
  overallScore: number
  passRatePercent: number
  weakestMetric: { name: string; score: number; hint: string } | null
  lowestQuestions: Array<{ question: string; overallScore: number }>
  narrative: string
}

export function interpretResults(
  results: EvaluationResults,
  passThreshold: number,
  runConfig: RunConfigSummary
): Interpretation {
  const passed = results.overallScore >= passThreshold

  let weakestMetric: Interpretation["weakestMetric"] = null
  let lowestScore = Infinity

  for (const [name, score] of Object.entries(results.metrics)) {
    if (score < lowestScore) {
      lowestScore = score
      const glossary = METRIC_GLOSSARY[name as RagMetricName]
      weakestMetric = {
        name,
        score,
        hint: glossary?.ifLow ?? "Review retrieval and answer quality.",
      }
    }
  }

  const lowestQuestions = [...results.perQuestion]
    .sort((left, right) => left.overallScore - right.overallScore)
    .slice(0, 3)
    .map((questionResult) => ({
      question: questionResult.question,
      overallScore: questionResult.overallScore,
    }))

  const modeLabel = runConfig.retrievalOnly ? "retrieval-only" : "full RAG"
  const headline = passed
    ? `Pass — overall ${results.overallScore.toFixed(2)} (threshold ${passThreshold}, ${modeLabel})`
    : `Below threshold — overall ${results.overallScore.toFixed(2)} (need ≥ ${passThreshold}, ${modeLabel})`

  const weakestLine = weakestMetric
    ? `Weakest metric: ${weakestMetric.name} (${weakestMetric.score.toFixed(2)}). ${weakestMetric.hint}`
    : "No per-metric breakdown available."

  const sampleLine =
    lowestQuestions.length > 0
      ? `Lowest-scoring questions: ${lowestQuestions
          .map(
            (questionResult) =>
              `"${truncate(questionResult.question, 48)}" (${questionResult.overallScore.toFixed(2)})`
          )
          .join("; ")}.`
      : ""

  const narrative = [headline, weakestLine, sampleLine]
    .filter(Boolean)
    .join(" ")

  return {
    headline,
    passed,
    passThreshold,
    overallScore: results.overallScore,
    passRatePercent: results.statistics.passedThresholdPercentage,
    weakestMetric,
    lowestQuestions,
    narrative,
  }
}

function truncate(text: string, max: number): string {
  const trimmed = text.replace(/\s+/g, " ").trim()
  return trimmed.length <= max ? trimmed : `${trimmed.slice(0, max - 1)}…`
}
