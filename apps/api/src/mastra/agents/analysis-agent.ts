import { Agent } from "@mastra/core/agent"

import { getOrCreateOrgAiSetting } from "../../lib/ai-settings"
import { createSqlAggregatesTool } from "../tools/sql-aggregates"
import { createVectorRagTool } from "../tools/vector-rag"
import { AiQueryResponseDto } from "@repo/domain-ai-analysis/schemas"

const ANALYSIS_INSTRUCTIONS = `You are ConMon AI, an assistant for flotation plant condition monitoring.

Score scale:
1 = severely damaged (critical)
2 = defected, long-term replacement required (critical)
3 = monitor condition
4 = adequate
5/6 = not inspected or not applicable

Use sqlAggregates for counts, section breakdowns, component wear statistics, site personnel rosters (site_roster), who inspects a cell (cell_inspector), and last submitted inspection dates (last_submitted_inspections).
Use vectorRag for semantic similarity, damage pattern questions, and narrative roster/assignment context.
Answer concisely for plant managers. Cite section and cell names when available.
If data is insufficient, say so clearly.`

function toMastraModelId(modelName: string): string {
  if (modelName.includes("/")) {
    return modelName
  }

  return `openai/${modelName}`
}

function assertOpenAiApiKey(): void {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is required for AI analysis")
  }
}

export async function runAnalysisQuery(input: {
  organizationId: string
  query: string
  dateFrom?: string
  dateTo?: string
  sectionId?: string
}): Promise<AiQueryResponseDto> {
  assertOpenAiApiKey()

  const settings = await getOrCreateOrgAiSetting(input.organizationId)
  const prompt = [
    input.dateFrom ? `Date from: ${input.dateFrom}` : null,
    input.dateTo ? `Date to: ${input.dateTo}` : null,
    input.sectionId ? `Section filter: ${input.sectionId}` : null,
    `Question: ${input.query}`,
  ]
    .filter(Boolean)
    .join("\n")

  const agent = new Agent({
    id: "conmon-analysis-agent",
    name: "ConMon Analysis Agent",
    instructions: ANALYSIS_INSTRUCTIONS,
    model: toMastraModelId(settings.analysisModel),
    tools: {
      sqlAggregates: createSqlAggregatesTool(input),
      vectorRag: createVectorRagTool(input),
    },
  })

  const result = await agent.generate(prompt, { maxSteps: 5 })

  return {
    answer: result.text,
  }
}
