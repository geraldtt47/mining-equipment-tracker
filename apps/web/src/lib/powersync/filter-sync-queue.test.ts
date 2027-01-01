import { describe, expect, test } from "vitest"

import {
  DEFAULT_SYNC_QUEUE_FILTERS,
  filterSyncQueueRows,
} from "./filter-sync-queue.ts"
import type { PendingCrudRow } from "./sync-queue.ts"

const sampleRows: PendingCrudRow[] = [
  {
    clientId: 1,
    operation: "PATCH",
    table: "inspection_items",
    recordId: "item-1",
    label: "440FT30-4",
    summary: "Rotor score set to 2",
    inspectionId: "inspection-1",
    cellId: "cell-1",
    linkHref: "/artisan/assignments",
    timestamp: "2026-08-22T14:10:00.000Z",
  },
  {
    clientId: 2,
    operation: "PUT",
    table: "inspection_photos",
    recordId: "photo-1",
    label: "440FT06-1",
    summary: "Photo evidence for Hood",
    inspectionId: "inspection-2",
    cellId: "cell-2",
    linkHref: "/artisan/assignments",
    timestamp: "2026-08-22T14:11:00.000Z",
  },
  {
    clientId: 3,
    operation: "PATCH",
    table: "inspections",
    recordId: "inspection-1",
    label: "440FT30-4",
    summary: "Submit inspection for upload",
    inspectionId: "inspection-1",
    cellId: "cell-1",
    linkHref: "/artisan/assignments",
    timestamp: "2026-08-22T14:12:00.000Z",
  },
]

describe("filterSyncQueueRows", () => {
  test("returns all rows when filters are default", () => {
    expect(filterSyncQueueRows(sampleRows, DEFAULT_SYNC_QUEUE_FILTERS)).toHaveLength(3)
  })

  test("filters by operation", () => {
    const filtered = filterSyncQueueRows(sampleRows, {
      ...DEFAULT_SYNC_QUEUE_FILTERS,
      operationFilter: "PUT",
    })

    expect(filtered).toHaveLength(1)
    expect(filtered[0]?.table).toBe("inspection_photos")
  })

  test("filters by table", () => {
    const filtered = filterSyncQueueRows(sampleRows, {
      ...DEFAULT_SYNC_QUEUE_FILTERS,
      tableFilter: "inspections",
    })

    expect(filtered).toHaveLength(1)
    expect(filtered[0]?.summary).toBe("Submit inspection for upload")
  })

  test("filters by search term across cell and summary", () => {
    const filtered = filterSyncQueueRows(sampleRows, {
      ...DEFAULT_SYNC_QUEUE_FILTERS,
      searchTerm: "440FT06",
    })

    expect(filtered).toHaveLength(1)
    expect(filtered[0]?.label).toBe("440FT06-1")
  })
})
