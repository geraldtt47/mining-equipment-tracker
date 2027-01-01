import { describe, expect, test } from "bun:test"

import { conmonGoldenCaseSchema, toGroundTruthPairs } from "../lib/load-dataset"

describe("conmon golden dataset", () => {
  test("parses optional filter fields", () => {
    const row = conmonGoldenCaseSchema.parse({
      id: "filter-window",
      question: "Q?",
      expectedAnswer: "A.",
      dateFrom: "2025-01-01",
      sectionId: "sec-1",
    })
    expect(row.sectionId).toBe("sec-1")
  })

  test("merges filters into ground-truth metadata", () => {
    const pairs = toGroundTruthPairs([
      {
        id: "x",
        question: "Q",
        expectedAnswer: "A",
        sectionId: "sec-9",
      },
    ])
    expect(pairs[0]?.metadata?.sectionId).toBe("sec-9")
  })
})
