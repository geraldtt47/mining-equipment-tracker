export type InspectionDraftSyncProgress = {
  label: string
  completedSteps: number
  totalSteps: number
  percent: number
  localSheetReady: boolean
  serverReady: boolean
  pendingCrudCount: number
  pendingPhotoCount: number
  photosUploading: boolean
  readyForSubmit: boolean
  showProgress: boolean
}

const SYNC_PROGRESS_STEPS_ONLINE = 4

export function deriveInspectionDraftSyncProgress(input: {
  localSheetReady: boolean
  serverReady: boolean
  pendingCrudCount: number
  pendingPhotoCount: number
  photosUploading: boolean
  isOnline: boolean
}): InspectionDraftSyncProgress {
  const localReady = input.localSheetReady
  const serverReady = input.isOnline ? input.serverReady : true
  const queueClear = input.pendingCrudCount === 0
  const photosIdle = !input.photosUploading && input.pendingPhotoCount === 0

  const completedSteps = localReady
    ? [true, serverReady, queueClear, photosIdle].filter(Boolean).length
    : 0

  const totalSteps = SYNC_PROGRESS_STEPS_ONLINE
  const percent = Math.round((completedSteps / totalSteps) * 100)

  const readyForSubmit = input.isOnline
    ? localReady && serverReady && queueClear && photosIdle
    : localReady && photosIdle

  let label = "Ready to submit"
  if (!localReady) {
    label = "Preparing score sheet…"
  } else if (input.isOnline && !input.serverReady) {
    label = "Syncing draft to server…"
  } else if (!queueClear) {
    label = "Uploading inspection changes…"
  } else if (input.photosUploading) {
    label = "Uploading photos…"
  } else if (input.pendingPhotoCount > 0) {
    label = "Waiting for photos to finish uploading…"
  }

  const showProgress = input.isOnline
    ? completedSteps < totalSteps || !readyForSubmit
    : !localReady || input.photosUploading || input.pendingPhotoCount > 0

  return {
    label,
    completedSteps,
    totalSteps,
    percent: readyForSubmit ? 100 : Math.max(percent, localReady ? 8 : 0),
    localSheetReady: localReady,
    serverReady,
    pendingCrudCount: input.pendingCrudCount,
    pendingPhotoCount: input.pendingPhotoCount,
    photosUploading: input.photosUploading,
    readyForSubmit,
    showProgress,
  }
}
