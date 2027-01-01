import { describe, expect, test } from "bun:test"

import { formatContextChunksForEval } from "./format-context-chunks"

describe("formatContextChunksForEval", () => {
  test("formats inspection and knowledge chunks", () => {
    const formatted = formatContextChunksForEval([
      {
        sourceType: "inspection",
        distance: 0.12,
        inspectionId: "insp-1",
        cellNumber: "440FT01-1",
        sectionName: "Bank A",
        inspectionDate: "2025-03-01",
        snippet: "Disperser: score 1",
      },
      {
        sourceType: "knowledge",
        distance: 0.2,
        knowledgeChunkId: "chunk-1",
        title: "Impala roster",
        category: "ROSTER",
        snippet: "Site manager: Jane",
      },
    ])

    expect(formatted[0]).toContain("[inspection insp-1]")
    expect(formatted[0]).toContain("440FT01-1")
    expect(formatted[1]).toContain("[knowledge chunk-1]")
    expect(formatted[1]).toContain("Impala roster")
  })
})
