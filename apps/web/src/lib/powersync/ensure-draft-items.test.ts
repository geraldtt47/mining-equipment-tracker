import { describe, expect, test, vi } from "vitest"

import {
  ensureDraftInspectionItems,
  incomingSheetDropsComponentCoverage,
  keepVisibleScores,
  restoreMissingInspectionItems,
} from "./inspection-repo"

describe("ensureDraftInspectionItems", () => {
  test("inserts missing component rows on an existing draft", async () => {
    const execute = vi.fn(async () => undefined)
    const database = {
      execute,
      getAll: vi.fn(async () => [
        {
          id: "item-1",
          inspection_id: "insp-1",
          component_id: "comp-a",
          score: 0,
          damage_notes: null,
        },
      ]),
    }

    await ensureDraftInspectionItems(database as never, "insp-1", [
      {
        id: "comp-a",
        name: "A",
        sortOrder: 0,
        siteId: "site-1",
        createdAt: "",
        updatedAt: "",
      },
      {
        id: "comp-b",
        name: "B",
        sortOrder: 1,
        siteId: "site-1",
        createdAt: "",
        updatedAt: "",
      },
    ])

    expect(execute).toHaveBeenCalledTimes(1)
    expect(execute.mock.calls[0]?.[0]).toContain("INSERT INTO inspection_items")
    expect(execute.mock.calls[0]?.[1]?.[2]).toBe("comp-b")
  })
})

describe("incomingSheetDropsComponentCoverage", () => {
  test("ignores an empty sheet that has not loaded yet", () => {
    expect(
      incomingSheetDropsComponentCoverage({
        currentComponentIds: [],
        nextComponentIds: [],
        requiredComponentIds: ["comp-a"],
      })
    ).toBe(false)
  })

  test("keeps the current sheet when the next read loses a component", () => {
    expect(
      incomingSheetDropsComponentCoverage({
        currentComponentIds: ["comp-a", "comp-b"],
        nextComponentIds: ["comp-a"],
        requiredComponentIds: ["comp-a", "comp-b"],
      })
    ).toBe(true)
  })

  test("accepts a read that still covers every component", () => {
    expect(
      incomingSheetDropsComponentCoverage({
        currentComponentIds: ["comp-a", "comp-b"],
        nextComponentIds: ["comp-b", "comp-a"],
        requiredComponentIds: ["comp-a", "comp-b"],
      })
    ).toBe(false)
  })
})

describe("keepVisibleScores", () => {
  test("keeps the score on screen when the next read is zero", () => {
    const merged = keepVisibleScores({
      currentItems: [
        {
          id: "item-1",
          inspection_id: "insp-1",
          component_id: "comp-a",
          score: 3,
          damage_notes: "watch",
        },
      ],
      nextItems: [
        {
          id: "item-1",
          inspection_id: "insp-1",
          component_id: "comp-a",
          score: 0,
          damage_notes: null,
        },
      ],
      serverItems: [],
    })

    expect(merged[0]?.score).toBe(3)
    expect(merged[0]?.damage_notes).toBe("watch")
  })

  test("uses the server score when the local read and the screen are unset", () => {
    const merged = keepVisibleScores({
      currentItems: [],
      nextItems: [
        {
          id: "item-1",
          inspection_id: "insp-1",
          component_id: "comp-a",
          score: 0,
          damage_notes: null,
        },
      ],
      serverItems: [
        {
          id: "server-item",
          inspection_id: "insp-1",
          component_id: "comp-a",
          score: 4,
          damage_notes: null,
        },
      ],
    })

    expect(merged[0]?.score).toBe(4)
  })
})

describe("restoreMissingInspectionItems", () => {
  test("reinserts a missing row with the score already on screen", async () => {
    const execute = vi.fn(async () => undefined)
    const database = {
      execute,
      getAll: vi.fn(async () => []),
    }

    await restoreMissingInspectionItems(
      database as never,
      "insp-1",
      [{ id: "comp-a" }],
      [
        {
          id: "item-1",
          inspection_id: "insp-1",
          component_id: "comp-a",
          score: 3,
          damage_notes: null,
        },
      ]
    )

    expect(execute.mock.calls[0]?.[1]).toEqual([
      "item-1",
      "insp-1",
      "comp-a",
      3,
      null,
    ])
  })
})
