import type { SyncStatusDotState } from "@/components/sync/sync-status-dot.ts"
import { SyncStatusDot } from "@/components/sync/sync-status-dot.tsx"
import { Card, CardContent } from "@repo/ui/components/card"
import { cn } from "@repo/ui/lib/utils"

type SyncSignalLampProps = {
  statusDotState: SyncStatusDotState
  statusLabel: string
  pendingCount: number
  className?: string
}

export function SyncSignalLamp({
  statusDotState,
  statusLabel,
  pendingCount,
  className,
}: SyncSignalLampProps) {
  return (
    <Card className={cn("border-border/80", className)}>
      <CardContent className="flex items-center gap-4 p-4 sm:p-5">
        <SyncStatusDot size="lamp" state={statusDotState} />
        <div className="min-w-0 flex-1">
          <p className="text-muted-foreground text-xs font-medium uppercase tracking-wide">
            Sync Signal
          </p>
          <p className="text-xl font-semibold sm:text-2xl">{statusLabel}</p>
          <p className="text-muted-foreground text-sm">
            {pendingCount === 0
              ? "No local changes waiting to upload."
              : `${pendingCount} local change(s) in the upload queue.`}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
