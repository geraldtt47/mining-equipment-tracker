import { describe, expect, test, vi } from "vitest"

import type { PowerSyncDatabase } from "@powersync/web"

vi.mock("./photo-store", () => ({
  listLocalPhotoIds: vi.fn(async () => ["photo-1"]),
  getLocalPhoto: vi.fn(),
  deleteLocalPhoto: vi.fn(),
}))

import { listPhotosPendingUpload } from "./photo-sync"

function createMockDatabase(rows: {
  photos: Array<{
    id: string
    inspection_id: string
    component_id: string
    phase: "BEFORE" | "AFTER"
    storage_key: string
  }>
  inspections: Array<{ id: string; cell_id: string }>
}): PowerSyncDatabase {
  return {
    getOptional: async (query: string, params: string[]) => {
      if (query.includes("inspection_photos")) {
        const photo = rows.photos.find((row) => row.id === params[0])
        return photo ?? null
      }

      if (query.includes("inspections")) {
        const inspection = rows.inspections.find((row) => row.id === params[0])
        return inspection ?? null
      }

      return null
    },
  } as unknown as PowerSyncDatabase
}

describe("photo-sync", () => {
  test("lists photos with empty storage keys as pending uploads", async () => {
    const database = createMockDatabase({
      photos: [
        {
          id: "photo-1",
          inspection_id: "inspection-1",
          component_id: "rotor",
          phase: "BEFORE",
          storage_key: "",
        },
      ],
      inspections: [{ id: "inspection-1", cell_id: "cell-1" }],
    })

    const pending = await listPhotosPendingUpload(database)

    expect(pending).toEqual([
      {
        photoId: "photo-1",
        inspectionId: "inspection-1",
        componentId: "rotor",
        phase: "BEFORE",
        cellId: "cell-1",
        cellNumber: null,
      },
    ])
  })
})
