import type { PendingCrudRow } from "./sync-queue.ts"

export type SyncQueueOperationFilter = "ALL" | "PUT" | "PATCH" | "DELETE"

export type SyncQueueTableFilter =
  | "ALL"
  | "inspections"
  | "inspection_items"
  | "inspection_photos"

export type SyncQueueFilters = {
  searchTerm: string
  operationFilter: SyncQueueOperationFilter
  tableFilter: SyncQueueTableFilter
}

export const DEFAULT_SYNC_QUEUE_FILTERS: SyncQueueFilters = {
  searchTerm: "",
  operationFilter: "ALL",
  tableFilter: "ALL",
}

export function filterSyncQueueRows(
  rows: PendingCrudRow[],
  filters: SyncQueueFilters
): PendingCrudRow[] {
  const searchNeedle = filters.searchTerm.trim().toLowerCase()

  return rows.filter((row) => {
    if (
      filters.operationFilter !== "ALL" &&
      row.operation.toUpperCase() !== filters.operationFilter
    ) {
      return false
    }

    if (filters.tableFilter !== "ALL" && row.table !== filters.tableFilter) {
      return false
    }

    if (searchNeedle.length === 0) {
      return true
    }

    const searchableText = [row.label, row.summary, row.operation, row.table]
      .join(" ")
      .toLowerCase()

    return searchableText.includes(searchNeedle)
  })
}
