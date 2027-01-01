import { beforeEach, describe, expect, test, vi } from "vitest"

const { uploadData, apiRequest, postPowerSyncCrud } = vi.hoisted(() => ({
  uploadData: vi.fn(),
  apiRequest: vi.fn(),
  postPowerSyncCrud: vi.fn(),
}))

vi.mock("./connector", () => ({
  ConmonBackendConnector: class MockConmonBackendConnector {
    uploadData = uploadData
  },
}))

vi.mock("@repo/shared/http", async () => {
  const actual =
    await vi.importActual<typeof import("@repo/shared/http")>(
      "@repo/shared/http"
    )

  return {
    ...actual,
    apiRequest,
  }
})

vi.mock("./upload-actor", () => ({
  getPowerSyncUploadActor: () => "artisan-1",
  resolvePowerSyncUploadActor: async () => "artisan-1",
}))

vi.mock("./powersync-upload-http", async () => {
  const actual = await vi.importActual<
    typeof import("./powersync-upload-http")
  >("./powersync-upload-http")

  return {
    ...actual,
    postPowerSyncCrud,
    isPowerSyncUploadRateLimited: () => false,
    sleepUntilPowerSyncUploadAllowed: async () => undefined,
  }
})

import {
  clearCachedInspectionDraftReadyOnServer,
  ensureInspectionUploadedForPresign,
  syncInspectionDraftToServer,
} from "./ensure-inspection-uploaded"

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

function createDatabaseMock(input: {
  pendingCount: number
  execute?: ReturnType<typeof vi.fn>
  itemRows?: unknown[]
}) {
  return {
    execute: input.execute ?? vi.fn(async () => undefined),
    getOptional: vi.fn(async (query: string) => {
      if (query.includes("COUNT(*)")) {
        return { pending_count: input.pendingCount }
      }
      if (query.includes("FROM inspections WHERE")) {
        return inspectionRow
      }
      return null
    }),
    getAll: vi.fn(async (query: string) => {
      if (query.includes("inspection_items")) {
        return input.itemRows ?? []
      }
      return []
    }),
  }
}

describe("ensureInspectionUploadedForPresign", () => {
  beforeEach(() => {
    uploadData.mockReset()
    uploadData.mockResolvedValue(undefined)
    apiRequest.mockReset()
    postPowerSyncCrud.mockReset()
    clearCachedInspectionDraftReadyOnServer("insp-1")
  })

  test("pushes inspection header when draft is not ready on server", async () => {
    let draftReadyOnServer = false
    postPowerSyncCrud.mockImplementation(async () => {
      draftReadyOnServer = true
      return { applied: 1, errors: [] }
    })
    apiRequest.mockImplementation(async (path: string) => {
      if (path.includes("/ready")) {
        if (!draftReadyOnServer) {
          return { ready: false }
        }
        return { ready: true }
      }
      throw new Error(`Unexpected path: ${path}`)
    })

    const database = createDatabaseMock({ pendingCount: 0 })

    await ensureInspectionUploadedForPresign(database as never, "insp-1")

    expect(postPowerSyncCrud).toHaveBeenCalledWith([
      expect.objectContaining({
        type: "inspections",
        id: "insp-1",
      }),
    ])
  })

  test("returns immediately when draft header already exists on server", async () => {
    apiRequest.mockImplementation(async (path: string) => {
      if (path.includes("/ready")) {
        return { ready: true }
      }
      throw new Error(`Unexpected path: ${path}`)
    })

    const database = createDatabaseMock({ pendingCount: 0 })

    await ensureInspectionUploadedForPresign(database as never, "insp-1")

    expect(apiRequest).toHaveBeenCalledWith(
      "/api/inspections/drafts/insp-1/ready",
      { cache: "no-store" }
    )
  })

  test("throws when header upload returns server errors", async () => {
    postPowerSyncCrud.mockRejectedValue(
      new Error("inspections:insp-1: Cell not found")
    )
    apiRequest.mockImplementation(async (path: string) => {
      if (path.includes("/ready")) {
        return { ready: false }
      }
      throw new Error(`Unexpected path: ${path}`)
    })

    const database = createDatabaseMock({ pendingCount: 0 })

    await expect(
      ensureInspectionUploadedForPresign(database as never, "insp-1")
    ).rejects.toThrow(/Cell not found/)
  })

  test("throws when inspection never becomes ready on server", async () => {
    postPowerSyncCrud.mockResolvedValue({ applied: 1, errors: [] })
    apiRequest.mockImplementation(async (path: string) => {
      if (path.includes("/ready")) {
        return { ready: false }
      }
      throw new Error(`Unexpected path: ${path}`)
    })

    const database = createDatabaseMock({ pendingCount: 0 })

    await expect(
      ensureInspectionUploadedForPresign(database as never, "insp-1")
    ).rejects.toThrow(/still syncing/i)
  }, 30_000)
})

describe("syncInspectionDraftToServer", () => {
  beforeEach(() => {
    uploadData.mockReset()
    uploadData.mockResolvedValue(undefined)
    apiRequest.mockReset()
    postPowerSyncCrud.mockReset()
    clearCachedInspectionDraftReadyOnServer("insp-1")
  })

  test("pushes local scores when draining leaves the upload queue in place", async () => {
    const itemRow = {
      id: "item-1",
      inspection_id: "insp-1",
      component_id: "comp-1",
      score: 2,
      damage_notes: "cracked",
    }
    let draftReadyOnServer = false

    apiRequest.mockImplementation(async (path: string) => {
      if (path.includes("/ready")) {
        return { ready: draftReadyOnServer }
      }
      throw new Error(`Unexpected path: ${path}`)
    })

    uploadData.mockImplementation(async () => {
      draftReadyOnServer = true
    })
    postPowerSyncCrud.mockResolvedValue({ applied: 2, errors: [] })

    const database = createDatabaseMock({
      pendingCount: 2,
      itemRows: [itemRow],
    })

    await syncInspectionDraftToServer(database as never, "insp-1")

    expect(uploadData).toHaveBeenCalled()
    const uploadedBatch = postPowerSyncCrud.mock.calls[0]?.[0] as {
      type: string
      opData?: { score?: number }
    }[]
    expect(
      uploadedBatch.some(
        (operation) =>
          operation.type === "inspection_items" && operation.opData?.score === 2
      )
    ).toBe(true)
  })

  test("pushes local scores when the draft header exists but the queue does not drain", async () => {
    const itemRow = {
      id: "item-1",
      inspection_id: "insp-1",
      component_id: "comp-1",
      score: 3,
      damage_notes: null,
    }

    apiRequest.mockImplementation(async (path: string) => {
      if (path.includes("/ready")) {
        return { ready: true }
      }
      throw new Error(`Unexpected path: ${path}`)
    })
    postPowerSyncCrud.mockResolvedValue({ applied: 2, errors: [] })

    const database = createDatabaseMock({
      pendingCount: 1,
      itemRows: [itemRow],
    })

    await syncInspectionDraftToServer(database as never, "insp-1")

    expect(postPowerSyncCrud).toHaveBeenCalled()
    const uploadedBatch = postPowerSyncCrud.mock.calls[0]?.[0] as {
      type: string
      opData?: { score?: number }
    }[]
    expect(
      uploadedBatch.some(
        (operation) =>
          operation.type === "inspection_items" && operation.opData?.score === 3
      )
    ).toBe(true)
  })

  test("pushes local scores when the header is ready and the queue is empty", async () => {
    const itemRow = {
      id: "item-1",
      inspection_id: "insp-1",
      component_id: "comp-1",
      score: 3,
      damage_notes: null,
    }

    apiRequest.mockImplementation(async (path: string) => {
      if (path.includes("/ready")) {
        return { ready: true }
      }
      throw new Error(`Unexpected path: ${path}`)
    })
    postPowerSyncCrud.mockResolvedValue({ applied: 2, errors: [] })

    const database = createDatabaseMock({
      pendingCount: 0,
      itemRows: [itemRow],
    })

    await syncInspectionDraftToServer(database as never, "insp-1")

    const uploadedBatch = postPowerSyncCrud.mock.calls[0]?.[0] as {
      type: string
      opData?: { score?: number }
    }[]
    expect(
      uploadedBatch.some(
        (operation) =>
          operation.type === "inspection_items" && operation.opData?.score === 3
      )
    ).toBe(true)
  })

  test("requeues a local draft when ps_crud is empty but server is not ready", async () => {
    let pendingCount = 0
    let readyChecks = 0

    postPowerSyncCrud.mockResolvedValue({ applied: 1, errors: [] })
    apiRequest.mockImplementation(async (path: string) => {
      if (path.includes("/ready")) {
        readyChecks += 1
        return { ready: readyChecks >= 10 }
      }

      throw new Error(`Unexpected path: ${path}`)
    })

    uploadData.mockImplementation(async () => {
      pendingCount = 0
    })

    const execute = vi.fn(async () => {
      pendingCount = 1
    })

    const database = {
      execute,
      getOptional: vi.fn(async (query: string) => {
        if (query.includes("COUNT(*)")) {
          return { pending_count: pendingCount }
        }
        if (query.includes("FROM inspections WHERE")) {
          return inspectionRow
        }
        return null
      }),
      getAll: vi.fn(async () => []),
    }

    await syncInspectionDraftToServer(database as never, "insp-1")

    expect(execute).toHaveBeenCalled()
    expect(uploadData).toHaveBeenCalled()
  })
})
