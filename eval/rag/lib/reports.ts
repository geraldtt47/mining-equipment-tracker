import fs from "node:fs/promises"
import path from "node:path"
import {
  ReportGenerator,
  type EvaluationResults,
} from "@ikrigel/ragas-lib-typescript"

import type { Interpretation, RunConfigSummary } from "./interpret"
import { METRIC_GLOSSARY, renderGlossaryMarkdown } from "./metrics"
import { OUTPUT_DIR } from "./paths"

export type ReportBundlePaths = {
  resultsJson: string
  resultsWithGlossary: string
  reportJson: string
  reportCsv: string
  reportHtml: string
  metricsReferenceMd: string
}

export async function ensureOutputDir(): Promise<void> {
  await fs.mkdir(OUTPUT_DIR, { recursive: true })
}

export async function writeResultsJson(
  results: EvaluationResults,
  filePath = path.join(OUTPUT_DIR, "results.json")
): Promise<string> {
  await ensureOutputDir()
  await fs.writeFile(filePath, JSON.stringify(results, null, 2), "utf-8")
  return filePath
}

export async function generateAllReports(
  results: EvaluationResults,
  interpretation: Interpretation,
  runConfig: RunConfigSummary
): Promise<ReportBundlePaths> {
  await ensureOutputDir()

  const generator = new ReportGenerator()
  const glossaryMarkdown = renderGlossaryMarkdown()
  const description = `${interpretation.narrative}\n\nSee metrics-reference.md in the same folder for metric definitions.`

  const paths: ReportBundlePaths = {
    resultsJson: path.join(OUTPUT_DIR, "results.json"),
    resultsWithGlossary: path.join(OUTPUT_DIR, "results-with-glossary.json"),
    reportJson: path.join(OUTPUT_DIR, "report.json"),
    reportCsv: path.join(OUTPUT_DIR, "report.csv"),
    reportHtml: path.join(OUTPUT_DIR, "report.html"),
    metricsReferenceMd: path.join(OUTPUT_DIR, "metrics-reference.md"),
  }

  await writeResultsJson(results, paths.resultsJson)

  const enriched = {
    runConfig,
    glossary: METRIC_GLOSSARY,
    interpretation,
    summaryText: generator.generateSummary(results),
    results,
  }
  await fs.writeFile(
    paths.resultsWithGlossary,
    JSON.stringify(enriched, null, 2),
    "utf-8"
  )
  await fs.writeFile(paths.metricsReferenceMd, glossaryMarkdown, "utf-8")

  await generator.generate(results, {
    format: "json",
    outputPath: paths.reportJson,
    title: "ConMon Manager AI RAG Evaluation",
    description,
    includeDetails: true,
  })

  await generator.generate(results, {
    format: "csv",
    outputPath: paths.reportCsv,
    includeDetails: true,
  })

  await generator.generate(results, {
    format: "html",
    outputPath: paths.reportHtml,
    title: "ConMon Manager AI RAG Evaluation",
    description,
    includeCharts: true,
    includeDetails: true,
  })

  return paths
}

export async function regenerateReportsFromFile(
  resultsPath: string
): Promise<ReportBundlePaths> {
  const raw = await fs.readFile(resultsPath, "utf-8")
  const parsed = JSON.parse(raw) as
    | EvaluationResults
    | {
        results: EvaluationResults
        runConfig?: RunConfigSummary
        interpretation?: Interpretation
      }

  const results = "overallScore" in parsed ? parsed : parsed.results
  const runConfig: RunConfigSummary =
    "runConfig" in parsed && parsed.runConfig
      ? parsed.runConfig
      : {
          judgeProvider: results.metadata.provider,
          judgeModel: results.metadata.model,
          answerProvider: "unknown",
          answerModel: "unknown",
          retrievalOnly: false,
          mock: false,
        }

  const interpretation: Interpretation =
    "interpretation" in parsed && parsed.interpretation
      ? parsed.interpretation
      : {
          headline: `Overall ${results.overallScore.toFixed(2)}`,
          passed: true,
          passThreshold: 7,
          overallScore: results.overallScore,
          passRatePercent: results.statistics.passedThresholdPercentage,
          weakestMetric: null,
          lowestQuestions: [],
          narrative: generatorSummaryOnly(results),
        }

  return generateAllReports(results, interpretation, runConfig)
}

function generatorSummaryOnly(results: EvaluationResults): string {
  const reportGenerator = new ReportGenerator()
  return reportGenerator.generateSummary(results)
}
