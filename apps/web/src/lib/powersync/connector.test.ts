import { beforeEach, describe, expect, test, vi } from "vitest"

const { prependMissingInspectionHeaders } = vi.hoisted(() => ({
  prependMissingInspectionHeaders: vi.fn(),
}))

vi.mock("./upload-actor", () => ({
  getPowerSyncUploadActor: () => "artisan-1",
  resolvePowerSyncUploadActor: async () => "artisan-1",
}))

vi.mock("./inspection-crud-ownership", async () => {
  const actual = await vi.importActual<typeof import("./inspection-crud-ownership")>(
    "./inspection-crud-ownership"
  )

  return {
    ...actual,
    splitCrudByArtisanOwnership: vi.fn(async (_database, crud: unknown[]) => ({
      owned: crud,
      foreign: [],
    })),
    purgePendingCrudRecords: vi.fn(async () => 0),
  }
})

vi.mock("./inspection-crud-batch", async () => {
  const actual = await vi.importActual<typeof import("./inspection-crud-batch")>(
    "./inspection-crud-batch"
  )

  return {
    ...actual,
    prependMissingInspectionHeaders,
  }
})

import { ConmonBackendConnector } from "./connector"

describe("ConmonBackendConnector.uploadData", () => {
  beforeEach(() => {
    prependMissingInspectionHeaders.mockReset()
    vi.stubGlobal("fetch", vi.fn())
  })

  test("prepends missing inspection headers before posting queued CRUD", async () => {
    const transactionCrud = [
      {
        op: "PUT",
        type: "inspection_items",
        id: "item-1",
        opData: { inspection_id: "insp-1", component_id: "comp-1", score: 2 },
      },
    ]
    const uploadCrud = [
      {
        op: "PUT",
        type: "inspections",
        id: "insp-1",
        opData: { cell_id: "cell-1", status: "DRAFT" },
      },
      ...transactionCrud,
    ]

    prependMissingInspectionHeaders.mockResolvedValue(uploadCrud)

    const complete = vi.fn(async () => undefined)
    const database = {
      getNextCrudTransaction: vi.fn(async () => ({
        crud: transactionCrud.map((operation) => ({
          op: operation.op,
          table: operation.type,
          id: operation.id,
          opData: operation.opData,
        })),
        complete,
      })),
    }

    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ applied: 2, errors: [] }), { status: 200 })
    )

    const connector = new ConmonBackendConnector()
    await connector.uploadData(database as never)

    expect(prependMissingInspectionHeaders).toHaveBeenCalledWith(
      database,
      transactionCrud,
      "artisan-1"
    )

    const fetchCall = vi.mocked(fetch).mock.calls[0]
    expect(fetchCall?.[0]).toBe("/api/powersync/upload")
    const requestBody = JSON.parse((fetchCall?.[1]?.body as string) ?? "{}") as {
      crud: { type: string }[]
    }
    expect(requestBody.crud.map((operation) => operation.type)).toEqual([
      "inspections",
      "inspection_items",
    ])
    expect(complete).toHaveBeenCalled()
  })

  test("returns without fetch when there is no pending transaction", async () => {
    const database = {
      getNextCrudTransaction: vi.fn(async () => null),
    }

    const connector = new ConmonBackendConnector()
    await connector.uploadData(database as never)

    expect(fetch).not.toHaveBeenCalled()
    expect(prependMissingInspectionHeaders).not.toHaveBeenCalled()
  })
})
