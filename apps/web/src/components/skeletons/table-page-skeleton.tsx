import { Skeleton } from "@repo/ui/components/skeleton"

type TablePageSkeletonProps = {
  columnCount?: number
  rowCount?: number
}

export function TablePageSkeleton({
  columnCount = 5,
  rowCount = 8,
}: TablePageSkeletonProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto rounded-md border">
        <div className="flex gap-4 border-b p-4">
          {Array.from({ length: columnCount }).map((_, columnIndex) => (
            <Skeleton className="h-4 flex-1" key={`header-${columnIndex}`} />
          ))}
        </div>
        {Array.from({ length: rowCount }).map((_, rowIndex) => (
          <div className="flex gap-4 border-b p-4 last:border-b-0" key={`row-${rowIndex}`}>
            {Array.from({ length: columnCount }).map((_, columnIndex) => (
              <Skeleton className="h-4 flex-1" key={`cell-${rowIndex}-${columnIndex}`} />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
