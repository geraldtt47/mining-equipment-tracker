import type { AnalysisContextSource } from "./analysis-context-source"

export function formatContextChunksForEval(
  sources: AnalysisContextSource[]
): string[] {
  return sources.map((source) => {
    if (source.sourceType === "inspection") {
      const header = [
        source.sectionName ? `Section: ${source.sectionName}` : null,
        source.cellNumber ? `Cell: ${source.cellNumber}` : null,
        source.inspectionDate ? `Date: ${source.inspectionDate}` : null,
        `Distance: ${source.distance.toFixed(4)}`,
      ]
        .filter(Boolean)
        .join(" · ")
      return `[inspection${source.inspectionId ? ` ${source.inspectionId}` : ""}] ${header}\n${source.snippet}`
    }

    const header = [
      source.title ? `Title: ${source.title}` : null,
      source.category ? `Category: ${source.category}` : null,
      `Distance: ${source.distance.toFixed(4)}`,
    ]
      .filter(Boolean)
      .join(" · ")
    return `[knowledge${source.knowledgeChunkId ? ` ${source.knowledgeChunkId}` : ""}] ${header}\n${source.snippet}`
  })
}
