const TARGET_BYTES = 250_000

async function encodeCanvasBlob(
  canvas: HTMLCanvasElement,
  mimeType: "image/webp" | "image/jpeg",
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob(resolve, mimeType, quality)
  })
}

export async function compressImageToWebp(file: File): Promise<Blob> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error("Unsupported image format")
  }

  let width = bitmap.width
  let height = bitmap.height
  let quality = 0.82
  let lastBlob: Blob | null = null

  for (let attempt = 0; attempt < 6; attempt += 1) {
    const canvas = document.createElement("canvas")
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext("2d")
    if (!context) {
      throw new Error("Canvas is not available")
    }
    context.drawImage(bitmap, 0, 0, width, height)

    let blob = await encodeCanvasBlob(canvas, "image/webp", quality)
    if (!blob) {
      blob = await encodeCanvasBlob(canvas, "image/jpeg", quality)
    }

    if (blob) {
      lastBlob = blob
      if (blob.size <= TARGET_BYTES) {
        return blob
      }
    }

    if (quality > 0.45) {
      quality -= 0.12
    } else {
      width = Math.round(width * 0.85)
      height = Math.round(height * 0.85)
    }
  }

  if (lastBlob) {
    return lastBlob
  }

  throw new Error("Could not compress image")
}
