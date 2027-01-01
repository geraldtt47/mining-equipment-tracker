import { describe, expect, test } from "vitest"

import { humanizeCrudRow } from "./sync-queue"

describe("humanizeCrudRow", () => {
  test("maps inspection submit to field-friendly summary", () => {
    const result = humanizeCrudRow({
      clientId: 3,
      operation: "PATCH",
      table: "inspections",
      recordId: "inspection-1",
      opData: { status: "SUBMITTED", cell_id: "cell-440ft30-4" },
      cellId: "cell-440ft30-4",
      cellNumber: "440FT30-4",
      inspectionId: "inspection-1",
    })

    expect(result.summary).toBe("Submit inspection for upload")
    expect(result.label).toBe("440FT30-4")
    expect(result.inspectionId).toBe("inspection-1")
  })

  test("maps inspection item score updates with component label", () => {
    const result = humanizeCrudRow({
      clientId: 1,
      operation: "PATCH",
      table: "inspection_items",
      recordId: "item-rotor",
      opData: { score: 2 },
      cellId: "cell-440ft01-1",
      cellNumber: "440FT01-1",
      componentLabel: "Rotor",
      inspectionId: "inspection-1",
    })

    expect(result.summary).toBe("Rotor score set to 2")
    expect(result.label).toBe("440FT01-1")
  })

  test("maps photo uploads to evidence summary", () => {
    const result = humanizeCrudRow({
      clientId: 2,
      operation: "PUT",
      table: "inspection_photos",
      recordId: "photo-1",
      opData: {},
      cellId: "cell-440ft01-1",
      componentLabel: "Hood",
      inspectionId: "inspection-1",
    })

    expect(result.summary).toBe("Photo evidence for Hood")
  })
})
