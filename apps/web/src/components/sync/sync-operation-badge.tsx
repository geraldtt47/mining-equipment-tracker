import { Badge } from "@repo/ui/components/badge"
import { cn } from "@repo/ui/lib/utils"

import {
  formatSyncOperationLabel,
  syncOperationBadgeClass,
} from "@/components/sync/sync-operation-badge.ts"

type SyncOperationBadgeProps = {
  operation: string
  className?: string
}

export function SyncOperationBadge({ operation, className }: SyncOperationBadgeProps) {
  return (
    <Badge
      className={cn(syncOperationBadgeClass(operation), className)}
      variant="outline"
    >
      {formatSyncOperationLabel(operation)}
    </Badge>
  )
}
