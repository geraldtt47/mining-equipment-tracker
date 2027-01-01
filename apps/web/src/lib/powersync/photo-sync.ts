import type { PowerSyncDatabase } from "@powersync/web"

import { getLocalPhoto, listLocalPhotoIds } from "./photo-store"
import { upsertPhotoRow } from "./inspection-repo"
import { uploadLocalPhotoToMinio } from "./upload-photo"

export type PendingPhotoUpload = {
  photoId: string
  inspectionId: string
  componentId: string
  phase: "BEFORE" | "AFTER"
  cellId: string | null
  cellNumber: string | null
}

export async function listPhotosPendingUpload(
  database: PowerSyncDatabase
): Promise<PendingPhotoUpload[]> {
  const localPhotoIds = await listLocalPhotoIds()

  if (localPhotoIds.length === 0) {
    return []
  }

  const pendingPhotos: PendingPhotoUpload[] = []
  const cellNumberCache = new Map<string, string | null>()

  for (const photoId of localPhotoIds) {
    const photoRow = (await database.getOptional(
      `SELECT id, inspection_id, component_id, phase, storage_key FROM inspection_photos WHERE id = ?`,
      [photoId]
    )) as
      | {
          id: string
          inspection_id: string
          component_id: string
          phase: "BEFORE" | "AFTER"
          storage_key: string
        }
      | null

    if (!photoRow || photoRow.storage_key.length > 0) {
      continue
    }

    const inspection = (await database.getOptional(
      `SELECT cell_id FROM inspections WHERE id = ?`,
      [photoRow.inspection_id]
    )) as { cell_id?: string } | null

    const cellId = inspection?.cell_id ?? null
    let cellNumber: string | null = null

    if (cellId) {
      if (cellNumberCache.has(cellId)) {
        cellNumber = cellNumberCache.get(cellId) ?? null
      } else {
        const cellRow = (await database.getOptional(
          `SELECT cell_number FROM flotation_cells WHERE id = ?`,
          [cellId]
        )) as { cell_number?: string } | null
        cellNumber = cellRow?.cell_number ?? null
        cellNumberCache.set(cellId, cellNumber)
      }
    }

    pendingPhotos.push({
      photoId: photoRow.id,
      inspectionId: photoRow.inspection_id,
      componentId: photoRow.component_id,
      phase: photoRow.phase,
      cellId,
      cellNumber,
    })
  }

  return pendingPhotos
}

export async function countPhotosPendingUpload(database: PowerSyncDatabase): Promise<number> {
  const pendingPhotos = await listPhotosPendingUpload(database)
  return pendingPhotos.length
}

export type PhotoFlushResult = {
  uploadedCount: number
  failedCount: number
  errors: string[]
}

export async function flushPendingPhotoUploads(
  database: PowerSyncDatabase
): Promise<PhotoFlushResult> {
  const pendingPhotos = await listPhotosPendingUpload(database)
  let uploadedCount = 0
  let failedCount = 0
  const errors: string[] = []

  for (const pendingPhoto of pendingPhotos) {
    const localBlob = await getLocalPhoto(pendingPhoto.photoId)
    if (!localBlob) {
      failedCount += 1
      errors.push(`Missing local blob for photo ${pendingPhoto.photoId}`)
      continue
    }

    try {
      const storageKey =
        (await uploadLocalPhotoToMinio({
          photoId: pendingPhoto.photoId,
          inspectionId: pendingPhoto.inspectionId,
          componentId: pendingPhoto.componentId,
          database,
        })) ?? ""

      if (!storageKey) {
        throw new Error("Upload returned no storage key")
      }

      await upsertPhotoRow({
        database,
        photoId: pendingPhoto.photoId,
        inspectionId: pendingPhoto.inspectionId,
        componentId: pendingPhoto.componentId,
        phase: pendingPhoto.phase,
        storageKey,
      })

      uploadedCount += 1
    } catch (error) {
      failedCount += 1
      errors.push(
        error instanceof Error ? error.message : `Failed to upload photo ${pendingPhoto.photoId}`
      )
    }
  }

  return { uploadedCount, failedCount, errors }
}
