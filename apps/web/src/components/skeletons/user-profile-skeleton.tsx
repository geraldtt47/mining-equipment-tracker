import { Card, CardContent, CardHeader } from "@repo/ui/components/card"
import { Skeleton } from "@repo/ui/components/skeleton"

export function UserProfileSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <Skeleton className="h-5 w-56" />
      <Card className="overflow-hidden">
        <div className="border-b bg-muted/30 p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <Skeleton className="size-20 shrink-0 rounded-full" />
            <div className="flex min-w-0 flex-1 flex-col gap-3">
              <div className="space-y-2">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-8 w-48" />
                <Skeleton className="h-4 w-64" />
              </div>
              <Skeleton className="h-6 w-52" />
              <Skeleton className="h-4 w-40" />
            </div>
          </div>
        </div>
      </Card>
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-40" />
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-40 w-full" />
        </CardContent>
      </Card>
    </div>
  )
}
