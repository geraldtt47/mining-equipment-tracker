import { describe, expect, test } from "vitest"

import { sortPowerSyncCrudOperations } from "./crud-upload-order"

describe("sortPowerSyncCrudOperations", () => {
  test("orders inspections before items and photos", () => {
    const sorted = sortPowerSyncCrudOperations([
      { op: "PATCH", type: "inspection_items", id: "item-1" },
      { op: "PUT", type: "inspection_photos", id: "photo-1" },
      { op: "PUT", type: "inspections", id: "insp-1" },
    ])

    expect(sorted.map((operation) => operation.type)).toEqual([
      "inspections",
      "inspection_items",
      "inspection_photos",
    ])
  })

  test("orders items before inspections when batch submits with child rows", () => {
    const sorted = sortPowerSyncCrudOperations([
      {
        op: "PUT",
        type: "inspections",
        id: "insp-1",
        opData: { status: "SUBMITTED" },
      },
      {
        op: "PATCH",
        type: "inspection_items",
        id: "item-1",
        opData: { inspection_id: "insp-1", score: 4 },
      },
    ])

    expect(sorted.map((operation) => operation.type)).toEqual([
      "inspection_items",
      "inspections",
    ])
  })
})
