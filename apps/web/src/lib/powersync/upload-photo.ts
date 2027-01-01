import type { PowerSyncDatabase } from "@powersync/web"
import { deleteLocalPhoto, getLocalPhoto } from "./photo-store"
import { ensureInspectionUploadedForPresign } from "./ensure-inspection-uploaded"
import { apiRequest, HeadlessApiError } from "@repo/shared/http"
const PRESIGN_RETRY_ATTEMPTS = 3
const PRESIGN_RETRY_DELAY_MS = 400

function getUploadContentType(blob: Blob): "image/webp" | "image/jpeg" {
  return blob.type === "image/jpeg" ? "image/jpeg" : "image/webp"
}

function getUploadFilename(
  photoId: string,
  contentType: "image/webp" | "image/jpeg"
): string {
  const extension = contentType === "image/jpeg" ? "jpg" : "webp"
  return `${photoId}.${extension}`
}

async function sleep(milliseconds: number): Promise<void> {
  await new Promise((resolve) => {
    window.setTimeout(resolve, milliseconds)
  })
}

function shouldRetryPresign(error: unknown): boolean {
  if (!(error instanceof HeadlessApiError)) {
    return false
  }

  return (
    error.status === 403 ||
    error.status === 404 ||
    error.message.toLowerCase().includes("inspection")
  )
}

async function requestPresign(input: {
  photoId: string
  inspectionId: string
  componentId: string
  contentType: "image/webp" | "image/jpeg"
}): Promise<{ uploadUrl: string; storageKey: string }> {
  return apiRequest<{ uploadUrl: string; storageKey: string }>(
    "/api/media/presign",
    {
      method: "POST",
      body: {
        filename: getUploadFilename(input.photoId, input.contentType),
        contentType: input.contentType,
        purpose: "inspection",
        inspectionId: input.inspectionId,
        componentId: input.componentId,
      },
    }
  )
}

export async function uploadLocalPhotoToMinio(input: {
  photoId: string
  inspectionId: string
  componentId: string
  database?: PowerSyncDatabase
}): Promise<string | null> {
  const blob = await getLocalPhoto(input.photoId)
  if (!blob) {
    return null
  }

  if (input.database && navigator.onLine) {
    await ensureInspectionUploadedForPresign(input.database, input.inspectionId)
  }

  const contentType = getUploadContentType(blob)
  let lastError: unknown

  for (let attempt = 0; attempt < PRESIGN_RETRY_ATTEMPTS; attempt += 1) {
    try {
      const presign = await requestPresign({
        photoId: input.photoId,
        inspectionId: input.inspectionId,
        componentId: input.componentId,
        contentType,
      })

      const putResponse = await fetch(presign.uploadUrl, {
        method: "PUT",
        headers: { "content-type": contentType },
        body: blob,
      })

      if (!putResponse.ok) {
        throw new Error("MinIO upload failed")
      }

      await deleteLocalPhoto(input.photoId)
      return presign.storageKey
    } catch (error) {
      lastError = error
      if (
        !shouldRetryPresign(error) ||
        attempt === PRESIGN_RETRY_ATTEMPTS - 1
      ) {
        throw error
      }
      await sleep(PRESIGN_RETRY_DELAY_MS * (attempt + 1))
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("MinIO upload failed")
}
