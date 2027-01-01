import { useEffect, useState } from "react"
import { toast } from "@/lib/toast.ts"

import { useSyncStatus, useSyncStatusFallback } from "@/hooks/use-sync-status.ts"
import { useSessionAppRole } from "@/lib/session-app-role.ts"
import { usePowerSyncDb } from "@/lib/powersync/powersync-context"
import {
  flushPendingPhotoUploads,
  listPhotosPendingUpload,
  type PendingPhotoUpload,
} from "@/lib/powersync/photo-sync.ts"
import { flushPendingCrudQueue } from "@/lib/powersync/sync-drain"
import { useResetLocalOfflineData } from "@/lib/powersync/use-reset-local-offline-data"

import { SyncDiagnosticsPanel } from "./sync-diagnostics-panel.tsx"
import { SyncLayout } from "./layouts/sync-layout.tsx"

type SyncPageContentProps = {
  description?: string
  showTitle?: boolean
}

function SyncPageContentConnected({ description, showTitle = true }: SyncPageContentProps) {
  const powerSync = usePowerSyncDb()
  const status = useSyncStatus()
  const appRole = useSessionAppRole()
  const { isResetting, resetLocalOfflineData } = useResetLocalOfflineData()
  const [pendingPhotoRows, setPendingPhotoRows] = useState<PendingPhotoUpload[]>([])
  const [isRetryingPhotos, setIsRetryingPhotos] = useState(false)
  const [isSyncingQueue, setIsSyncingQueue] = useState(false)

  useEffect(() => {
    if (!powerSync) {
      return
    }

    let cancelled = false

    const refreshPendingPhotos = async () => {
      const rows = await listPhotosPendingUpload(powerSync)
      if (!cancelled) {
        setPendingPhotoRows(rows)
      }
    }

    const intervalId = window.setInterval(() => {
      void refreshPendingPhotos()
    }, 4000)
    const timeoutId = window.setTimeout(() => {
      void refreshPendingPhotos()
    }, 0)

    return () => {
      cancelled = true
      window.clearInterval(intervalId)
      window.clearTimeout(timeoutId)
    }
  }, [powerSync])

  async function handleRetryPhotoUploads() {
    if (!powerSync) {
      return
    }

    setIsRetryingPhotos(true)
    try {
      const result = await flushPendingPhotoUploads(powerSync)
      const refreshedRows = await listPhotosPendingUpload(powerSync)
      setPendingPhotoRows(refreshedRows)

      if (result.uploadedCount > 0) {
        toast.success(
          `${result.uploadedCount} photo${result.uploadedCount === 1 ? "" : "s"} uploaded`
        )
      }

      if (result.failedCount > 0) {
        toast.error(result.errors[0] ?? "Some photo uploads failed")
      }
    } finally {
      setIsRetryingPhotos(false)
    }
  }

  async function handleSyncQueueNow() {
    if (!powerSync) {
      return
    }

    setIsSyncingQueue(true)
    try {
      const { remainingCount } = await flushPendingCrudQueue(powerSync)
      if (remainingCount === 0) {
        toast.success("Upload queue cleared")
        return
      }

      toast.error(
        `${remainingCount} change(s) could not upload. Check that the API and PowerSync are running, or clear local offline data.`
      )
    } catch (error) {
      const message = error instanceof Error ? error.message : "Upload failed"
      toast.error(message)
    } finally {
      setIsSyncingQueue(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {showTitle ? (
        <div>
          <h1 className="text-2xl font-medium">Offline Sync</h1>
          {description ? (
            <p className="text-muted-foreground text-sm">{description}</p>
          ) : (
            <p className="text-muted-foreground text-sm">
              Track connection state and local changes waiting to upload.
            </p>
          )}
        </div>
      ) : null}

      <SyncLayout
        isResettingLocalData={isResetting}
        isRetryingPhotos={isRetryingPhotos}
        isSyncingQueue={isSyncingQueue}
        onResetLocalData={() => {
          void resetLocalOfflineData()
        }}
        onRetryPhotoUploads={() => {
          void handleRetryPhotoUploads()
        }}
        onSyncQueueNow={() => {
          void handleSyncQueueNow()
        }}
        pendingPhotoRows={pendingPhotoRows}
        pendingRows={status.pendingRows}
        status={status}
      />

      {appRole === "ADMIN" ? (
        <SyncDiagnosticsPanel rawRows={status.pendingRows} status={status} />
      ) : null}
    </div>
  )
}

function SyncPageContentFallback({ description, showTitle = true }: SyncPageContentProps) {
  const status = useSyncStatusFallback()
  const appRole = useSessionAppRole()
  const { isResetting, resetLocalOfflineData } = useResetLocalOfflineData()

  return (
    <div className="flex flex-col gap-4">
      {showTitle ? (
        <div>
          <h1 className="text-2xl font-medium">Offline Sync</h1>
          {description ? (
            <p className="text-muted-foreground text-sm">{description}</p>
          ) : (
            <p className="text-muted-foreground text-sm">
              Offline sync is initializing. Status will update when PowerSync is ready.
            </p>
          )}
        </div>
      ) : null}

      <SyncLayout
        isResettingLocalData={isResetting}
        onResetLocalData={() => {
          void resetLocalOfflineData()
        }}
        pendingRows={[]}
        status={status}
      />

      {appRole === "ADMIN" ? (
        <SyncDiagnosticsPanel rawRows={[]} status={status} />
      ) : null}
    </div>
  )
}

export function SyncPageContent(props: SyncPageContentProps) {
  const powerSync = usePowerSyncDb()

  if (!powerSync) {
    return <SyncPageContentFallback {...props} />
  }

  return <SyncPageContentConnected {...props} />
}
