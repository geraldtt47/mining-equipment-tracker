import { useEffect, useMemo, useRef, useState } from "react"
import { useStatus } from "@powersync/react"

import {
  usePowerSyncDb,
  usePowerSyncInitError,
} from "@/lib/powersync/powersync-context"
import { countPendingCrud } from "@/lib/powersync/inspection-repo"
import { countPhotosPendingUpload } from "@/lib/powersync/photo-sync"
import { getPowerSyncEndpoint } from "@/lib/powersync/sync-endpoint.ts"
import {
  listPendingCrudRows,
  type PendingCrudRow,
} from "@/lib/powersync/sync-queue.ts"
import {
  deriveSyncStatusDotState,
  type SyncStatusDotState,
} from "@/components/sync/sync-status-dot.ts"

export type SyncConnectionState = "synced" | "syncing" | "offline"

export type SyncStatusSnapshot = {
  isOnline: boolean
  pendingCount: number
  pendingPhotoCount: number
  pendingRows: PendingCrudRow[]
  connected: boolean
  uploading: boolean
  downloading: boolean
  lastSyncedAt: Date | null
  uploadError: Error | undefined
  downloadError: Error | undefined
  connectionState: SyncConnectionState
  statusDotState: SyncStatusDotState
  statusLabel: string
  badgeVariant: "outline" | "secondary"
  endpoint: string | null
  isReady: boolean
}

const POLL_INTERVAL_MS = 4000
export const RECONNECT_GRACE_MS = 5000

export function deriveConnectionState(input: {
  isOnline: boolean
  connected: boolean
  connecting: boolean
  pendingCount: number
  pendingPhotoCount: number
  sdkUploading: boolean
  reconnectGraceActive: boolean
}): SyncConnectionState {
  if (!input.isOnline) {
    return "offline"
  }

  if (input.connecting || input.reconnectGraceActive) {
    return "syncing"
  }

  if (!input.connected) {
    return "offline"
  }

  if (input.pendingCount > 0 || input.pendingPhotoCount > 0 || input.sdkUploading) {
    return "syncing"
  }

  return "synced"
}

export function deriveStatusLabel(input: {
  connectionState: SyncConnectionState
  isOnline: boolean
  connected: boolean
  connecting: boolean
  reconnectGraceActive: boolean
  hasSynced: boolean
  pendingCount: number
  pendingPhotoCount: number
}): string {
  const totalPending = input.pendingCount + input.pendingPhotoCount

  if (input.connectionState === "offline") {
    if (!input.isOnline) {
      return totalPending > 0 ? `Offline (${totalPending} Queued)` : "Offline"
    }

    return totalPending > 0
      ? `Sync Unavailable (${totalPending} Queued)`
      : "Sync Unavailable"
  }

  if (input.connectionState === "syncing") {
    if ((input.connecting || input.reconnectGraceActive) && !input.connected) {
      return "Connecting…"
    }

    if (input.connected && !input.hasSynced) {
      return "Sync Pending"
    }

    if (input.pendingPhotoCount > 0 && input.pendingCount === 0) {
      return `Syncing (${input.pendingPhotoCount} Photo${input.pendingPhotoCount === 1 ? "" : "s"} Pending)`
    }

    if (totalPending > 0) {
      return `Syncing (${totalPending} Pending)`
    }

    return "Syncing"
  }

  if (input.connected && !input.hasSynced) {
    return "Sync Pending"
  }

  return "Online & Synced"
}

function useReconnectGracePeriod(connected: boolean, powerSyncReady: boolean): boolean {
  const [reconnectGraceActive, setReconnectGraceActive] = useState(false)
  const previousConnectedRef = useRef<boolean | null>(null)

  useEffect(() => {
    function startGracePeriod() {
      setReconnectGraceActive(true)
      window.setTimeout(() => {
        setReconnectGraceActive(false)
      }, RECONNECT_GRACE_MS)
    }

    function handleOnline() {
      startGracePeriod()
    }

    function handleOffline() {
      setReconnectGraceActive(false)
    }

    window.addEventListener("online", handleOnline)
    window.addEventListener("offline", handleOffline)
    return () => {
      window.removeEventListener("online", handleOnline)
      window.removeEventListener("offline", handleOffline)
    }
  }, [])

  useEffect(() => {
    if (!powerSyncReady) {
      return
    }

    const activateId = window.setTimeout(() => {
      setReconnectGraceActive(true)
    }, 0)
    const deactivateId = window.setTimeout(() => {
      setReconnectGraceActive(false)
    }, RECONNECT_GRACE_MS)

    return () => {
      window.clearTimeout(activateId)
      window.clearTimeout(deactivateId)
    }
  }, [powerSyncReady])

  useEffect(() => {
    const previousConnected = previousConnectedRef.current
    previousConnectedRef.current = connected

    if (previousConnected !== true || connected) {
      return
    }

    const activateId = window.setTimeout(() => {
      setReconnectGraceActive(true)
    }, 0)
    const deactivateId = window.setTimeout(() => {
      setReconnectGraceActive(false)
    }, RECONNECT_GRACE_MS)

    return () => {
      window.clearTimeout(activateId)
      window.clearTimeout(deactivateId)
    }
  }, [connected])

  return reconnectGraceActive
}

/**
 * Reads PowerSync queue + SDK status. Call only under `PowerSyncContext.Provider`.
 */
export function useSyncStatus(): SyncStatusSnapshot {
  const powerSync = usePowerSyncDb()
  const sdkStatus = useStatus()
  const [isOnline, setIsOnline] = useState(
    typeof navigator === "undefined" ? true : navigator.onLine
  )
  const [pendingCount, setPendingCount] = useState(0)
  const [pendingPhotoCount, setPendingPhotoCount] = useState(0)
  const [pendingRows, setPendingRows] = useState<PendingCrudRow[]>([])

  useEffect(() => {
    function handleOnline() {
      setIsOnline(true)
    }
    function handleOffline() {
      setIsOnline(false)
    }

    window.addEventListener("online", handleOnline)
    window.addEventListener("offline", handleOffline)
    return () => {
      window.removeEventListener("online", handleOnline)
      window.removeEventListener("offline", handleOffline)
    }
  }, [])

  useEffect(() => {
    if (!powerSync) {
      return
    }

    let cancelled = false

    const refresh = async () => {
      const [pending, rows, pendingPhotos] = await Promise.all([
        countPendingCrud(powerSync),
        listPendingCrudRows(powerSync),
        countPhotosPendingUpload(powerSync),
      ])

      if (!cancelled) {
        setPendingCount(pending)
        setPendingRows(rows)
        setPendingPhotoCount(pendingPhotos)
      }
    }

    const intervalId = window.setInterval(() => {
      void refresh()
    }, POLL_INTERVAL_MS)
    const timeoutId = window.setTimeout(() => {
      void refresh()
    }, 0)

    return () => {
      cancelled = true
      window.clearInterval(intervalId)
      window.clearTimeout(timeoutId)
    }
  }, [powerSync])

  const connected = sdkStatus.connected
  const connecting = sdkStatus.connecting ?? false
  const hasSynced = sdkStatus.hasSynced ?? false
  const lastSyncedAt = sdkStatus.lastSyncedAt ?? null
  const dataFlowStatus = sdkStatus.dataFlowStatus
  const uploadError = dataFlowStatus?.uploadError
  const downloadError = dataFlowStatus?.downloadError
  const downloading = dataFlowStatus?.downloading ?? false
  const sdkUploading = dataFlowStatus?.uploading ?? false
  const hasPendingUploads = pendingCount > 0 || pendingPhotoCount > 0
  const uploading = sdkUploading || hasPendingUploads
  const reconnectGraceActive = useReconnectGracePeriod(connected, powerSync !== null)

  const connectionState = deriveConnectionState({
    isOnline,
    connected,
    connecting,
    pendingCount,
    pendingPhotoCount,
    sdkUploading,
    reconnectGraceActive,
  })

  const statusLabel = deriveStatusLabel({
    connectionState,
    isOnline,
    connected,
    connecting,
    reconnectGraceActive,
    hasSynced,
    pendingCount,
    pendingPhotoCount,
  })
  const badgeVariant: "outline" | "secondary" =
    connectionState === "syncing" ? "secondary" : "outline"
  const statusDotState = deriveSyncStatusDotState({
    isOnline,
    connectionState,
    isReady: powerSync !== null,
    uploadError,
    downloadError,
  })

  return useMemo(
    () => ({
      isOnline,
      pendingCount,
      pendingPhotoCount,
      pendingRows,
      connected,
      uploading,
      downloading,
      lastSyncedAt,
      uploadError,
      downloadError,
      connectionState,
      statusDotState,
      statusLabel,
      badgeVariant,
      endpoint: getPowerSyncEndpoint(),
      isReady: powerSync !== null,
    }),
    [
      badgeVariant,
      connected,
      connectionState,
      downloading,
      downloadError,
      isOnline,
      lastSyncedAt,
      pendingCount,
      pendingPhotoCount,
      pendingRows,
      powerSync,
      statusDotState,
      statusLabel,
      uploadError,
      uploading,
    ]
  )
}

export function useSyncStatusFallback(): SyncStatusSnapshot {
  const initErrorMessage = usePowerSyncInitError()
  const [isOnline, setIsOnline] = useState(
    typeof navigator === "undefined" ? true : navigator.onLine
  )

  useEffect(() => {
    function handleOnline() {
      setIsOnline(true)
    }
    function handleOffline() {
      setIsOnline(false)
    }

    window.addEventListener("online", handleOnline)
    window.addEventListener("offline", handleOffline)
    return () => {
      window.removeEventListener("online", handleOnline)
      window.removeEventListener("offline", handleOffline)
    }
  }, [])

  const pendingCount = 0
  const pendingPhotoCount = 0

  if (initErrorMessage) {
    const downloadError = new Error(initErrorMessage)
    const connectionState: SyncConnectionState = "offline"

    return {
      isOnline,
      pendingCount,
      pendingPhotoCount,
      pendingRows: [],
      connected: false,
      uploading: false,
      downloading: false,
      lastSyncedAt: null,
      uploadError: undefined,
      downloadError,
      connectionState,
      statusDotState: deriveSyncStatusDotState({
        isOnline,
        connectionState,
        isReady: false,
        downloadError,
      }),
      statusLabel: "Sync Unavailable",
      badgeVariant: "outline",
      endpoint: getPowerSyncEndpoint(),
      isReady: false,
    }
  }

  const connectionState: SyncConnectionState = isOnline ? "syncing" : "offline"
  const statusLabel = isOnline
    ? "Connecting…"
    : deriveStatusLabel({
        connectionState,
        isOnline,
        connected: false,
        connecting: false,
        reconnectGraceActive: false,
        hasSynced: false,
        pendingCount,
        pendingPhotoCount,
      })

  return {
    isOnline,
    pendingCount,
    pendingPhotoCount,
    pendingRows: [],
    connected: false,
    uploading: false,
    downloading: false,
    lastSyncedAt: null,
    uploadError: undefined,
    downloadError: undefined,
    connectionState,
    statusDotState: deriveSyncStatusDotState({
      isOnline,
      connectionState,
      isReady: false,
    }),
    statusLabel,
    badgeVariant: connectionState === "syncing" ? "secondary" : "outline",
    endpoint: getPowerSyncEndpoint(),
    isReady: false,
  }
}
