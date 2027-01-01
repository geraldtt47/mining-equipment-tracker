import { Badge } from "@repo/ui/components/badge"

import { SyncStatusDot } from "@/components/sync/sync-status-dot.tsx"
import { useSyncStatus, useSyncStatusFallback } from "@/hooks/use-sync-status.ts"
import { usePowerSyncDb } from "@/lib/powersync/powersync-context"

function SyncStatusBadgeConnected() {
  const { statusLabel, badgeVariant, statusDotState } = useSyncStatus()

  return (
    <Badge variant={badgeVariant}>
      <SyncStatusDot state={statusDotState} />
      {statusLabel}
    </Badge>
  )
}

function SyncStatusBadgeFallback() {
  const { statusLabel, badgeVariant, statusDotState } = useSyncStatusFallback()

  return (
    <Badge variant={badgeVariant}>
      <SyncStatusDot state={statusDotState} />
      {statusLabel}
    </Badge>
  )
}

export function SyncStatusBadge() {
  const powerSync = usePowerSyncDb()

  if (!powerSync) {
    return <SyncStatusBadgeFallback />
  }

  return <SyncStatusBadgeConnected />
}
