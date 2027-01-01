import { beforeEach, describe, expect, test, vi } from "vitest"

import {
  buildInspectionDraftCrudBatch,
  hydratePartialInspectionItemOps,
  prependMissingInspectionHeaders,
} from "./inspection-crud-batch"

const inspectionRow = {
  id: "insp-1",
  cell_id: "cell-1",
  artisan_id: "artisan-1",
  inspection_date: "2026-08-27T12:00:00.000Z",
  status: "DRAFT" as const,
  organization_id: "org-1",
  created_at: "2026-08-27T12:00:00.000Z",
  updated_at: "2026-08-27T12:00:00.000Z",
}

describe("prependMissingInspectionHeaders", () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  test("prepends inspection header when batch only contains items", async () => {
    const database = {
      getOptional: vi.fn(async (query: string) => {
        if (query.includes("FROM inspections WHERE")) {
          return inspectionRow
        }
        return null
      }),
    }

    const result = await prependMissingInspectionHeaders(database as never, [
      {
        op: "PUT",
        type: "inspection_items",
        id: "item-1",
        opData: {
          inspection_id: "insp-1",
          component_id: "comp-1",
          score: 2,
        },
      },
    ])

    expect(result.map((operation) => operation.type)).toEqual([
      "inspections",
      "inspection_items",
    ])
    expect(result[0]).toMatchObject({
      type: "inspections",
      id: "insp-1",
      opData: expect.objectContaining({
        cell_id: "cell-1",
        status: "DRAFT",
      }),
    })
  })

  test("leaves batch unchanged when inspection header is already present", async () => {
    const database = {
      getOptional: vi.fn(async () => null),
    }

    const originalCrud = [
      {
        op: "PUT",
        type: "inspections",
        id: "insp-1",
        opData: { cell_id: "cell-1", status: "DRAFT" },
      },
      {
        op: "PUT",
        type: "inspection_items",
        id: "item-1",
        opData: { inspection_id: "insp-1", component_id: "comp-1", score: 2 },
      },
    ]

    const result = await prependMissingInspectionHeaders(
      database as never,
      originalCrud
    )

    expect(result).toEqual(originalCrud)
    expect(database.getOptional).not.toHaveBeenCalled()
  })

  test("resolves inspection_id from local item row when opData omits it", async () => {
    const database = {
      getOptional: vi.fn(async (query: string) => {
        if (query.includes("FROM inspections WHERE")) {
          return inspectionRow
        }
        if (query.includes("FROM inspection_items WHERE")) {
          return { inspection_id: "insp-1" }
        }
        return null
      }),
    }

    const result = await prependMissingInspectionHeaders(database as never, [
      {
        op: "PATCH",
        type: "inspection_items",
        id: "item-1",
        opData: { score: 3 },
      },
    ])

    expect(result[0]?.type).toBe("inspections")
    expect(result[0]?.id).toBe("insp-1")
  })
})

describe("hydratePartialInspectionItemOps", () => {
  test("fills a score patch from the local item row", async () => {
    const database = {
      getOptional: vi.fn(async () => ({
        inspection_id: "insp-1",
        component_id: "comp-1",
        score: 0,
        damage_notes: null,
      })),
    }

    const result = await hydratePartialInspectionItemOps(database as never, [
      {
        op: "PATCH",
        type: "inspection_items",
        id: "local-item",
        opData: { score: 3 },
      },
    ])

    expect(result).toEqual([
      {
        op: "PUT",
        type: "inspection_items",
        id: "local-item",
        opData: {
          inspection_id: "insp-1",
          component_id: "comp-1",
          score: 3,
          damage_notes: null,
        },
      },
    ])
  })

  test("drops a score patch whose local row is already gone", async () => {
    const database = {
      getOptional: vi.fn(async () => null),
    }

    const result = await hydratePartialInspectionItemOps(database as never, [
      {
        op: "PATCH",
        type: "inspection_items",
        id: "missing-item",
        opData: { score: 3 },
      },
    ])

    expect(result).toEqual([])
  })
})

describe("buildInspectionDraftCrudBatch", () => {
  test("returns inspection, items, and photos in table order", async () => {
    const database = {
      getOptional: vi.fn(async () => inspectionRow),
      getAll: vi.fn(async (query: string) => {
        if (query.includes("inspection_items")) {
          return [
            {
              id: "item-1",
              inspection_id: "insp-1",
              component_id: "comp-1",
              score: 1,
              damage_notes: null,
            },
          ]
        }
        if (query.includes("inspection_photos")) {
          return [
            {
              id: "photo-1",
              inspection_id: "insp-1",
              component_id: "comp-1",
              phase: "BEFORE",
              storage_key: "key-1",
              thumbnail_key: null,
            },
          ]
        }
        return []
      }),
    }

    const batch = await buildInspectionDraftCrudBatch(
      database as never,
      "insp-1"
    )

    expect(batch.map((operation) => operation.type)).toEqual([
      "inspections",
      "inspection_items",
      "inspection_photos",
    ])
  })
})
