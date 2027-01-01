#!/usr/bin/env bun
import path from "node:path"

import { EvaluationRunner } from "@ikrigel/ragas-lib-typescript"

import {
  ragEvalEmbeddingModel,
  ragEvalPrisma,
  resolveRagEvalOrganizationId,
} from "./lib/production-deps"
import { parseRunArgs } from "./lib/cli-args"
import { collectSample } from "./lib/collect-sample"
import { createRagEvalProgress } from "./lib/cli-progress"
import { interpretResults, type RunConfigSummary } from "./lib/interpret"
import { loadGoldenDataset, toGroundTruthPairs } from "./lib/load-dataset"
import { createRagMetrics, metricNamesForMode } from "./lib/metrics"
import { DEFAULT_DATASET_PATH, RESULTS_JSON } from "./lib/paths"
import {
  createRagEvalProvider,
  formatProviderBanner,
  resolveProviderName,
  validateRagEvalProviders,
} from "./lib/providers"
import { generateAllReports, regenerateReportsFromFile } from "./lib/reports"

function parsePassThreshold(): number {
  const raw = process.env.RAG_EVAL_PASS_THRESHOLD?.trim()
  const parsed = raw ? Number(raw) : 7
  return Number.isFinite(parsed) ? parsed : 7
}

function parseTopK(): number {
  const raw = process.env.RAG_EVAL_TOP_K?.trim()
  const parsed = raw ? Number(raw) : 5
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 5
}

async function main(): Promise<void> {
  const args = parseRunArgs(process.argv.slice(2))

  if (args.reportOnly) {
    const resultsPath = args.resultsPath ?? RESULTS_JSON
    const paths = await regenerateReportsFromFile(resultsPath)
    console.log(`Reports written under ${path.dirname(paths.reportHtml)}`)
    return
  }

  if (!args.mock && !process.env.DATABASE_URL?.trim()) {
    throw new Error(
      "DATABASE_URL is required for live RAG eval (use --mock for a smoke run without Postgres)."
    )
  }

  const datasetPath = args.datasetPath ?? DEFAULT_DATASET_PATH
  const cases = await loadGoldenDataset(datasetPath)
  const groundTruth = toGroundTruthPairs(cases)
  const passThreshold = parsePassThreshold()
  const topK = parseTopK()

  const judge = createRagEvalProvider("judge", args.judgeProvider, args.mock)
  const answer = createRagEvalProvider("answer", args.answerProvider, args.mock)
  const answerProviderName = args.mock
    ? "mock"
    : resolveProviderName("answer", args.answerProvider)

  const progress = createRagEvalProgress()

  try {
    await runEvaluationPipeline({
      args,
      cases,
      groundTruth,
      passThreshold,
      topK,
      judge,
      answer,
      answerProviderName,
      datasetPath,
      progress,
    })
  } finally {
    progress.endSpinner()
  }
}

async function runEvaluationPipeline(deps: {
  args: ReturnType<typeof parseRunArgs>
  cases: Awaited<ReturnType<typeof loadGoldenDataset>>
  groundTruth: ReturnType<typeof toGroundTruthPairs>
  passThreshold: number
  topK: number
  judge: ReturnType<typeof createRagEvalProvider>
  answer: ReturnType<typeof createRagEvalProvider>
  answerProviderName: ReturnType<typeof resolveProviderName>
  datasetPath: string
  progress: ReturnType<typeof createRagEvalProgress>
}): Promise<void> {
  const {
    args,
    cases,
    groundTruth,
    passThreshold,
    topK,
    judge,
    answer,
    answerProviderName,
    datasetPath,
    progress,
  } = deps

  progress.beginSpinner("Validating judge and answer providers…")
  await validateRagEvalProviders(judge, answer, {
    skipAnswerValidation: args.mock || args.retrievalOnly,
  })
  progress.endSpinner()

  console.log(formatProviderBanner(judge, answer))
  console.log(
    `Dataset: ${datasetPath} (${cases.length} cases) | mode: ${args.retrievalOnly ? "retrieval-only" : "full RAG"}`
  )

  const organizationId = args.mock
    ? "mock-org"
    : await resolveRagEvalOrganizationId()

  const ragAnswers: string[] = []
  const contextsList: string[][] = []

  progress.beginSpinner("Preparing…")
  for (let index = 0; index < cases.length; index += 1) {
    const entry = cases[index]!
    progress.updateCollection(index + 1, cases.length, entry.question)
    const sample = await collectSample(
      entry,
      {
        organizationId,
        prisma: ragEvalPrisma,
        embeddingModel: ragEvalEmbeddingModel,
        answerProvider: answer,
        answerProviderName,
        answerModelId: answer.model,
      },
      {
        topK,
        retrievalOnly: args.retrievalOnly,
        mock: args.mock,
        generateAnswer: !args.retrievalOnly,
      }
    )
    ragAnswers.push(sample.ragAnswer)
    contextsList.push(sample.contexts)
  }
  progress.endSpinner()
  progress.log(
    `Collected ${cases.length} samples (retrieval${args.retrievalOnly ? " only" : " + answers"}).`
  )

  const metricNames = metricNamesForMode(args.retrievalOnly)
  const metrics = createRagMetrics(metricNames, judge)

  const runner = new EvaluationRunner({
    concurrency: args.concurrency,
    passThreshold,
    continueOnError: args.mock,
  })

  progress.beginSpinner("Starting judge scoring…")
  const results = await runner.run(groundTruth, ragAnswers, metrics, {
    contexts: contextsList,
    providerName: judge.name,
    modelName: judge.model,
    onProgress: (current, total) => {
      progress.updateEvaluation(current, total)
    },
  })
  progress.endSpinner()

  const runConfig: RunConfigSummary = {
    judgeProvider: judge.name,
    judgeModel: judge.model,
    answerProvider: answer.name,
    answerModel: answer.model,
    retrievalOnly: args.retrievalOnly,
    mock: args.mock,
  }

  const interpretation = interpretResults(results, passThreshold, runConfig)

  progress.beginSpinner("Writing reports and metrics reference…")
  const paths = await generateAllReports(results, interpretation, runConfig)
  progress.endSpinner()

  console.log(interpretation.narrative)
  console.log(
    `\nArtifacts:\n- ${paths.resultsJson}\n- ${paths.reportHtml}\n- ${paths.metricsReferenceMd}`
  )
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
