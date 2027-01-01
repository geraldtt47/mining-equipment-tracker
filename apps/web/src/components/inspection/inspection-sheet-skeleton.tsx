import { Skeleton } from "@repo/ui/components/skeleton"

type InspectionSheetSkeletonProps = {
  rowCount?: number
}

export function InspectionSheetSkeleton({
  rowCount = 4,
}: InspectionSheetSkeletonProps) {
  return (
    <div className="flex flex-col gap-4">
      {Array.from({ length: rowCount }).map((_, index) => (
        <div
          className="rounded-lg border p-4"
          key={`inspection-sheet-skeleton-${index}`}
        >
          <Skeleton className="mb-3 h-5 w-2/5" />
          <div className="flex w-full gap-1.5">
            {Array.from({ length: 6 }).map((__, scoreIndex) => (
              <Skeleton
                className="aspect-square min-h-11 flex-1 rounded-lg"
                key={`score-skeleton-${index}-${scoreIndex}`}
              />
            ))}
          </div>
          <Skeleton className="mt-3 h-4 w-3/5" />
        </div>
      ))}
    </div>
  )
}
