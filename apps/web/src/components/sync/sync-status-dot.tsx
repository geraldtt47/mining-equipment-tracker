import { cn } from "@repo/ui/lib/utils"

import {
  syncStatusDotClass,
  type SyncStatusDotState,
} from "@/components/sync/sync-status-dot.ts"

type SyncStatusDotProps = {
  state: SyncStatusDotState
  size?: "badge" | "lamp"
  className?: string
}

export function SyncStatusDot({
  state,
  size = "badge",
  className,
}: SyncStatusDotProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "shrink-0 rounded-full",
        size === "badge" ? "size-2" : "size-14 border border-border/60",
        syncStatusDotClass(state, size),
        className
      )}
    />
  )
}
