import { beforeEach, describe, expect, test, vi } from "vitest"

import {
  parseForeignUploadErrorRecords,
  purgeForeignInspectionCrud,
  splitCrudByArtisanOwnership,
} from "./inspection-crud-ownership"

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

describe("splitCrudByArtisanOwnership", () => {
  test("keeps operations for the signed-in artisan", async () => {
    const database = {
      getOptional: vi.fn(async (query: string) => {
        if (query.includes("FROM inspections WHERE")) {
          return inspectionRow
        }
        return null
      }),
    }

    const result = await splitCrudByArtisanOwnership(
      database as never,
      [
        {
          op: "PUT",
          type: "inspection_items",
          id: "item-1",
          opData: { inspection_id: "insp-1", component_id: "comp-1", score: 2 },
        },
      ],
      "artisan-1"
    )

    expect(result.owned).toHaveLength(1)
    expect(result.foreign).toHaveLength(0)
  })

  test("drops operations tied to another artisan's inspection", async () => {
    const database = {
      getOptional: vi.fn(async (query: string) => {
        if (query.includes("FROM inspections WHERE")) {
          return { ...inspectionRow, artisan_id: "artisan-2" }
        }
        return null
      }),
    }

    const result = await splitCrudByArtisanOwnership(
      database as never,
      [
        {
          op: "PUT",
          type: "inspections",
          id: "insp-1",
          opData: { cell_id: "cell-1", status: "DRAFT" },
        },
      ],
      "artisan-1"
    )

    expect(result.owned).toHaveLength(0)
    expect(result.foreign).toHaveLength(1)
  })
})

describe("parseForeignUploadErrorRecords", () => {
  test("extracts foreign inspection records from upload errors", () => {
    const records = parseForeignUploadErrorRecords(
      "inspections:insp-1: Cannot mutate another artisan's inspection; inspection_items:item-1: Cannot mutate another artisan's inspection"
    )

    expect(records).toEqual([
      { type: "inspections", id: "insp-1" },
      { type: "inspection_items", id: "item-1" },
    ])
  })
})

describe("purgeForeignInspectionCrud", () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  test("removes queued rows that belong to another artisan", async () => {
    const execute = vi.fn(async () => undefined)
    const database = {
      execute,
      getAll: vi.fn(async () => [
        {
          id: "1",
          data: JSON.stringify({
            op: "PUT",
            type: "inspection_items",
            id: "item-1",
            data: { inspection_id: "insp-1", component_id: "comp-1", score: 2 },
          }),
        },
      ]),
      getOptional: vi.fn(async (query: string) => {
        if (query.includes("FROM inspections WHERE")) {
          return { ...inspectionRow, artisan_id: "artisan-2" }
        }
        if (query.includes("FROM inspection_items WHERE")) {
          return { inspection_id: "insp-1" }
        }
        return null
      }),
    }

    const removedCount = await purgeForeignInspectionCrud(database as never, "artisan-1")

    expect(removedCount).toBe(1)
    expect(execute).toHaveBeenCalledWith(`DELETE FROM ps_crud WHERE id = ?`, ["1"])
  })
})
