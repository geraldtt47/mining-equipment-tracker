import { ArtisanAssignmentsLayout } from "@/components/assignments/artisan/artisan-assignments-layout.tsx"
import { ListSkeleton } from "@/components/skeletons/list-skeleton.tsx"
import { useAssignmentWorkItems } from "@/hooks/use-assignment-work-items.ts"

export function ArtisanAssignmentsPage() {
  const { workItems, sites, sections, isPending } = useAssignmentWorkItems({
    mode: "artisan",
  })

  if (isPending) {
    return <ListSkeleton rowCount={6} />
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-medium">Shift Assignments</h1>
        <p className="text-muted-foreground text-sm">
          Cells assigned to you for this shift, sorted by inspection priority.
        </p>
      </div>

      <ArtisanAssignmentsLayout sections={sections} sites={sites} workItems={workItems} />
    </div>
  )
}
