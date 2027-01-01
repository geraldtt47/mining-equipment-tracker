import { Skeleton } from "@repo/ui/components/skeleton"

type CardGridSkeletonProps = {
  count?: number
}

export function CardGridSkeleton({ count = 6 }: CardGridSkeletonProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: count }).map((_, index) => (
        <Skeleton className="h-40 w-full rounded-xl" key={index} />
      ))}
    </div>
  )
}
