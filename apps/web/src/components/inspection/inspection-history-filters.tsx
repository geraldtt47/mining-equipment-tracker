import { Input } from "@repo/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select"

import type { ArtisanHistoryFilters, ArtisanHistoryStatusFilter } from "@/lib/inspections/enrich-artisan-history.ts"

type InspectionHistoryFiltersProps = {
  filters: ArtisanHistoryFilters
  onSearchChange: (searchTerm: string) => void
  onStatusChange: (statusFilter: ArtisanHistoryStatusFilter) => void
}

export function InspectionHistoryFilters({
  filters,
  onSearchChange,
  onStatusChange,
}: InspectionHistoryFiltersProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <Input
        aria-label="Search inspection history"
        className="sm:max-w-xs"
        onChange={(event) => {
          onSearchChange(event.target.value)
        }}
        placeholder="Search cell, site, or date…"
        value={filters.searchTerm}
      />
      <Select
        onValueChange={(value) => {
          onStatusChange(value as ArtisanHistoryStatusFilter)
        }}
        value={filters.statusFilter}
      >
        <SelectTrigger aria-label="Filter by status" className="sm:w-44">
          <SelectValue placeholder="All Statuses" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">All Statuses</SelectItem>
          <SelectItem value="DRAFT">Draft</SelectItem>
          <SelectItem value="SUBMITTED">Submitted</SelectItem>
        </SelectContent>
      </Select>
    </div>
  )
}
