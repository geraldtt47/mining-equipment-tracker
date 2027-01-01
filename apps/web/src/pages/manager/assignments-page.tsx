import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"

import { AssignmentPriorityQueueLayout } from "@/components/assignments/layouts/assignment-priority-queue.tsx"
import { ListSkeleton } from "@/components/skeletons/list-skeleton.tsx"
import {
  useAssignmentWorkItems,
  type AssignmentWorkItemFilters,
} from "@/hooks/use-assignment-work-items.ts"

export function ManagerAssignmentsPage() {
  const queryClient = useQueryClient()
  const [filters, setFilters] = useState<AssignmentWorkItemFilters>({})
  const { workItems, unassignedCells, sites, sections, artisans, isPending } =
    useAssignmentWorkItems({
      mode: "manager",
      filters,
    })

  if (isPending) {
    return <ListSkeleton rowCount={6} />
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-medium">Shift Assignments</h1>
        <p className="text-muted-foreground text-sm">
          Assign artisans to flotation cells, reassign coverage, and review urgency by site.
        </p>
      </div>

      <AssignmentPriorityQueueLayout
        artisans={artisans}
        filters={filters}
        mode="manager"
        onAssignmentChanged={() => {
          void queryClient.invalidateQueries({ queryKey: ["assignments"] })
        }}
        onFiltersChange={setFilters}
        sections={sections}
        sites={sites}
        unassignedCells={unassignedCells}
        workItems={workItems}
      />
    </div>
  )
}
