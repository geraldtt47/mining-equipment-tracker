import { Input } from "@repo/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select"

import type {
  SyncQueueFilters,
  SyncQueueOperationFilter,
  SyncQueueTableFilter,
} from "@/lib/powersync/filter-sync-queue.ts"

type SyncQueueFiltersProps = {
  filters: SyncQueueFilters
  onSearchChange: (searchTerm: string) => void
  onOperationChange: (operationFilter: SyncQueueOperationFilter) => void
  onTableChange: (tableFilter: SyncQueueTableFilter) => void
}

export function SyncQueueFiltersBar({
  filters,
  onSearchChange,
  onOperationChange,
  onTableChange,
}: SyncQueueFiltersProps) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
      <Input
        aria-label="Search upload queue"
        className="lg:max-w-sm"
        onChange={(event) => {
          onSearchChange(event.target.value)
        }}
        placeholder="Search cell no., summary, or operation…"
        value={filters.searchTerm}
      />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Select
          onValueChange={(value) => {
            onOperationChange(value as SyncQueueOperationFilter)
          }}
          value={filters.operationFilter}
        >
          <SelectTrigger aria-label="Filter by operation" className="sm:w-44">
            <SelectValue placeholder="All Operations" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Operations</SelectItem>
            <SelectItem value="PUT">Create</SelectItem>
            <SelectItem value="PATCH">Update</SelectItem>
            <SelectItem value="DELETE">Delete</SelectItem>
          </SelectContent>
        </Select>
        <Select
          onValueChange={(value) => {
            onTableChange(value as SyncQueueTableFilter)
          }}
          value={filters.tableFilter}
        >
          <SelectTrigger aria-label="Filter by change type" className="sm:w-48">
            <SelectValue placeholder="All Change Types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Change Types</SelectItem>
            <SelectItem value="inspections">Inspections</SelectItem>
            <SelectItem value="inspection_items">Component Scores</SelectItem>
            <SelectItem value="inspection_photos">Photos</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
