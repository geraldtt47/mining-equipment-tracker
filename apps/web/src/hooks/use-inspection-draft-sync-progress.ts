import { useEffect, useMemo, useState } from "react"
import type { PowerSyncDatabase } from "@powersync/web"

import type { InspectionPhotoUploadState } from "@/components/inspection/inspection-photo-attachments.tsx"
import {
  deriveInspectionDraftSyncProgress,
  type InspectionDraftSyncProgress,
} from "@/lib/powersync/inspection-draft-sync-progress"
import {
  getCachedInspectionDraftReadyOnServer,
  isInspectionDraftReadyOnServer,
} from "@/lib/powersync/ensure-inspection-uploaded"
import { countPendingCrudForInspection } from "@/lib/powersync/inspection-repo"
import { listPhotosPendingUpload } from "@/lib/powersync/photo-sync"

const POLL_INTERVAL_MS = 2_500

const idleProgress = deriveInspectionDraftSyncProgress({
  localSheetReady: false,
  serverReady: false,
  pendingCrudCount: 0,
  pendingPhotoCount: 0,
  photosUploading: false,
  isOnline: true,
})

function countPhotosUploading(
  photoUploadState: Record<string, InspectionPhotoUploadState>
): boolean {
  return Object.values(photoUploadState).some(
    (state) => state.status === "uploading"
  )
}

async function resolveServerDraftReady(input: {
  inspectionId: string
  localSheetReady: boolean
  pendingCrudCount: number
  pendingPhotoCount: number
  photosUploading: boolean
  isOnline: boolean
}): Promise<boolean> {
  if (!input.isOnline || !input.localSheetReady) {
    return false
  }

  const cachedReady = getCachedInspectionDraftReadyOnServer(input.inspectionId)
  const shouldProbeServer =
    cachedReady === null ||
    !cachedReady ||
    input.pendingCrudCount > 0 ||
    input.pendingPhotoCount > 0 ||
    input.photosUploading

  if (!shouldProbeServer) {
    return cachedReady
  }

  return isInspectionDraftReadyOnServer(input.inspectionId)
}

export function useInspectionDraftSyncProgress(input: {
  database: PowerSyncDatabase | null
  inspectionId: string | null
  enabled: boolean
  localSheetReady: boolean
  photoUploadState: Record<string, InspectionPhotoUploadState>
}): InspectionDraftSyncProgress {
  const [progress, setProgress] =
    useState<InspectionDraftSyncProgress>(idleProgress)

  const uploadingPhotoCount = useMemo(() => {
    return Object.values(input.photoUploadState).filter(
      (state) => state.status === "uploading"
    ).length
  }, [input.photoUploadState])

  useEffect(() => {
    if (!input.database || !input.inspectionId || !input.enabled) {
      setProgress(idleProgress)
      return
    }

    let cancelled = false

    const refresh = async () => {
      const isOnline = navigator.onLine
      const photosUploading = countPhotosUploading(input.photoUploadState)

      const pendingCrudCount = await countPendingCrudForInspection(
        input.database!,
        input.inspectionId!
      )
      const pendingPhotos = await listPhotosPendingUpload(input.database!)
      const pendingPhotoCount = pendingPhotos.filter(
        (photo) => photo.inspectionId === input.inspectionId
      ).length

      const serverReady = await resolveServerDraftReady({
        inspectionId: input.inspectionId!,
        localSheetReady: input.localSheetReady,
        pendingCrudCount,
        pendingPhotoCount,
        photosUploading,
        isOnline,
      })

      if (cancelled) {
        return
      }

      setProgress(
        deriveInspectionDraftSyncProgress({
          localSheetReady: input.localSheetReady,
          serverReady,
          pendingCrudCount,
          pendingPhotoCount,
          photosUploading,
          isOnline,
        })
      )
    }

    void refresh()
    const intervalId = window.setInterval(() => {
      void refresh()
    }, POLL_INTERVAL_MS)

    return () => {
      cancelled = true
      window.clearInterval(intervalId)
    }
  }, [
    input.database,
    input.enabled,
    input.inspectionId,
    input.localSheetReady,
    uploadingPhotoCount,
  ])

  return progress
}
