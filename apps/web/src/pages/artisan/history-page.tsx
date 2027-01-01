import { useState } from "react"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@repo/ui/components/empty"

import { InspectionHistoryFilters } from "@/components/inspection/inspection-history-filters.tsx"
import { InspectionHistoryLedger } from "@/components/inspection/inspection-history-ledger.tsx"
import { ListSkeleton } from "@/components/skeletons/list-skeleton.tsx"
import { useArtisanInspectionHistory } from "@/hooks/use-artisan-inspection-history.ts"
import type { ArtisanHistoryFilters } from "@/lib/inspections/enrich-artisan-history.ts"

export function ArtisanHistoryPage() {
  const [filters, setFilters] = useState<ArtisanHistoryFilters>({
    searchTerm: "",
    statusFilter: "ALL",
  })

  const { rows, userId, isPending, isEmpty } = useArtisanInspectionHistory(filters)

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-medium">Inspection History</h1>

      <InspectionHistoryFilters
        filters={filters}
        onSearchChange={(searchTerm) => {
          setFilters((current) => ({ ...current, searchTerm }))
        }}
        onStatusChange={(statusFilter) => {
          setFilters((current) => ({ ...current, statusFilter }))
        }}
      />

      {isPending ? <ListSkeleton rowCount={5} /> : null}

      {!isPending && isEmpty ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>No inspections found</EmptyTitle>
            <EmptyDescription>
              {filters.searchTerm || filters.statusFilter !== "ALL"
                ? "Try clearing your search or status filter."
                : "Start a new inspection from your shift assignments."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : null}

      {!isPending && !isEmpty ? (
        <InspectionHistoryLedger rows={rows} userId={userId} />
      ) : null}
    </div>
  )
}
