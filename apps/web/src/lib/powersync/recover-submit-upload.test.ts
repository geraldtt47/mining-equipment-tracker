import { describe, expect, test } from "vitest"

import {
  isPrematureSubmitUploadError,
  parseInspectionIdFromUploadError,
} from "./inspection-repo"

describe("premature submit upload recovery", () => {
  test("parses inspection id from upload error text", () => {
    const inspectionId = parseInspectionIdFromUploadError(
      "inspections:16317ec7-d674-4d57-ae44-35a1ec250405: Select a score for every component"
    )

    expect(inspectionId).toBe("16317ec7-d674-4d57-ae44-35a1ec250405")
  })

  test("detects premature submit validation errors", () => {
    expect(
      isPrematureSubmitUploadError(
        "inspections:insp-1: Select a score for every component"
      )
    ).toBe(true)
    expect(isPrematureSubmitUploadError("PowerSync upload failed")).toBe(false)
  })
})
