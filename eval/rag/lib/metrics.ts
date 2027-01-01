import type { BaseLLMProvider } from "@ikrigel/ragas-lib-typescript"
import {
  Coherence,
  ContextPrecision,
  ContextRecall,
  Faithfulness,
  Relevance,
} from "@ikrigel/ragas-lib-typescript"
import type { BaseMetric } from "@ikrigel/ragas-lib-typescript"

export const FULL_RAG_METRICS = [
  "faithfulness",
  "relevance",
  "coherence",
  "context_precision",
  "context_recall",
] as const

export const RETRIEVAL_ONLY_METRICS = [
  "context_precision",
  "context_recall",
] as const

export type RagMetricName = (typeof FULL_RAG_METRICS)[number]

export type MetricGlossaryEntry = {
  name: RagMetricName
  scale: "0-10" | "0-1"
  summary: string
  higherMeans: string
  ifLow: string
}

export const METRIC_GLOSSARY: Record<RagMetricName, MetricGlossaryEntry> = {
  faithfulness: {
    name: "faithfulness",
    scale: "0-10",
    summary:
      "How well the generated answer stays grounded in retrieved inspection and knowledge excerpts (no invented facts).",
    higherMeans: "The answer cites only what retrieval returned.",
    ifLow:
      "Check excerpt formatting, top-k, or the answer prompt leaking beyond context.",
  },
  relevance: {
    name: "relevance",
    scale: "0-10",
    summary: "How directly the answer addresses the manager's question.",
    higherMeans: "On-topic, complete response for the intent.",
    ifLow: "Retrieval may be off-topic or the answer template too generic.",
  },
  coherence: {
    name: "coherence",
    scale: "0-10",
    summary: "Clarity, structure, and readability of the answer.",
    higherMeans: "Easy to read manager summary.",
    ifLow: "Tune answer prompt length or model; check for truncated context.",
  },
  context_precision: {
    name: "context_precision",
    scale: "0-1",
    summary:
      "Share of retrieved chunks that are actually useful for answering.",
    higherMeans: "Most top-k chunks are on-target.",
    ifLow:
      "Lower top-k noise, improve embeddings, or revectorize after demo data edits.",
  },
  context_recall: {
    name: "context_recall",
    scale: "0-1",
    summary:
      "Whether retrieval surfaced enough text to support the reference answer.",
    higherMeans: "Key facts from expected answer appear in context.",
    ifLow: "Missing vectors, weak embeddings, or increase RAG_EVAL_TOP_K.",
  },
}

export function metricNamesForMode(retrievalOnly: boolean): RagMetricName[] {
  return retrievalOnly ? [...RETRIEVAL_ONLY_METRICS] : [...FULL_RAG_METRICS]
}

export function createRagMetrics(
  metricNames: RagMetricName[],
  provider: BaseLLMProvider
): BaseMetric[] {
  const metrics: BaseMetric[] = []

  for (const name of metricNames) {
    switch (name) {
      case "faithfulness":
        metrics.push(new Faithfulness(provider))
        break
      case "relevance":
        metrics.push(new Relevance(provider))
        break
      case "coherence":
        metrics.push(new Coherence(provider))
        break
      case "context_precision":
        metrics.push(new ContextPrecision(provider))
        break
      case "context_recall":
        metrics.push(new ContextRecall(provider))
        break
      default: {
        const unknown: string = name
        throw new Error(`Unknown metric: ${unknown}`)
      }
    }
  }

  return metrics
}

export function renderGlossaryMarkdown(): string {
  const lines = [
    "# RAG evaluation metrics",
    "",
    "Scores are produced by `@ikrigel/ragas-lib-typescript` using an LLM judge (see `RAG_EVAL_JUDGE_PROVIDER`).",
    "",
  ]

  for (const entry of Object.values(METRIC_GLOSSARY)) {
    lines.push(`## ${entry.name}`)
    lines.push("")
    lines.push(`- **Scale:** ${entry.scale}`)
    lines.push(`- **What it measures:** ${entry.summary}`)
    lines.push(`- **Higher is better when:** ${entry.higherMeans}`)
    lines.push(`- **If the score is low:** ${entry.ifLow}`)
    lines.push("")
  }

  lines.push("## Overall score")
  lines.push("")
  lines.push(
    "The library averages enabled per-question scores into `overallScore` and per-metric means. Compare `overallScore` to `RAG_EVAL_PASS_THRESHOLD` (default 7)."
  )
  lines.push("")
  lines.push(
    "`statistics.passedThresholdPercentage` is the share of questions whose per-question average meets the pass threshold."
  )

  return lines.join("\n")
}
