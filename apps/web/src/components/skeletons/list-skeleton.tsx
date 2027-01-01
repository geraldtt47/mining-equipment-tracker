import { Skeleton } from "@repo/ui/components/skeleton"

type ListSkeletonProps = {
  rowCount?: number
}

export function ListSkeleton({ rowCount = 5 }: ListSkeletonProps) {
  return (
    <div className="flex flex-col gap-3">
      {Array.from({ length: rowCount }).map((_, index) => (
        <Skeleton className="h-12 w-full rounded-md" key={index} />
      ))}
    </div>
  )
}
