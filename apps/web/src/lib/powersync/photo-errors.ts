import { HeadlessApiError } from "@repo/shared/http"

export function getPhotoSaveErrorMessage(error: unknown): string {
  if (error instanceof HeadlessApiError) {
    if (
      error.status === 403 ||
      error.message.toLowerCase().includes("inspection")
    ) {
      return "Photo upload failed because the inspection has not synced yet. Save draft and try again."
    }

    if (error.message.length > 0) {
      return `Could not upload photo: ${error.message}`
    }
  }

  const message = error instanceof Error ? error.message : "Unknown error"

  if (
    message.includes("Canvas is not available") ||
    message.includes("Could not compress")
  ) {
    return "This browser cannot process the image. Try Chrome or Edge, or use a smaller JPG/PNG."
  }

  if (
    message.includes("IndexedDB") ||
    message.includes("storage") ||
    message.includes("QuotaExceeded")
  ) {
    return "Photo storage is blocked in this preview. Open the app in a full browser tab."
  }

  if (message.includes("Unsupported image format")) {
    return "Unsupported image format. Use JPG or PNG."
  }

  if (
    message.includes("Inspection is still syncing") ||
    message.includes("Inspection not owned") ||
    message.includes("Cannot mutate another artisan's inspection")
  ) {
    return "Photo upload failed because the inspection has not synced yet. Save draft and try again."
  }

  if (
    message.includes("inspections:") ||
    message.includes("inspection_items:")
  ) {
    return `Could not sync inspection: ${message}`
  }

  if (message.includes("PowerSync upload failed")) {
    return "Photo upload failed because the inspection has not synced yet. Save draft and try again."
  }

  if (message.includes("MinIO upload failed")) {
    return "Photo storage upload failed. Check that MinIO is running and bucket CORS allows PUT from this app."
  }

  if (
    message.includes("Failed to fetch") ||
    message.includes("NetworkError") ||
    message.includes("network")
  ) {
    return "Could not reach photo storage. Check MinIO is running and CORS is configured for this origin."
  }

  return `Could not save photo: ${message}`
}
