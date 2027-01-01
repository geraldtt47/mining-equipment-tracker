const DEFAULT_MINIO_BUCKET_NAME = "conmon-inspections"

/**
 * user.image and cell.imageUrl may store a MinIO object key or a legacy public URL.
 */
export function parseImageStorageKey(
  imageField: string | null | undefined
): string | null {
  const trimmed = imageField?.trim()
  if (!trimmed) {
    return null
  }

  if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
    return trimmed
  }

  try {
    const url = new URL(trimmed)
    const pathSegments = url.pathname.split("/").filter(Boolean)
    if (pathSegments.length === 0) {
      return null
    }

    const bucketName = DEFAULT_MINIO_BUCKET_NAME
    if (pathSegments[0] === bucketName) {
      return pathSegments.slice(1).join("/")
    }

    return pathSegments.join("/")
  } catch {
    return null
  }
}

export function isImageStorageKey(
  imageField: string | null | undefined
): boolean {
  const trimmed = imageField?.trim()
  if (!trimmed) {
    return false
  }

  return !trimmed.startsWith("http://") && !trimmed.startsWith("https://")
}
