export const PDF_LOGO_MARGIN_PT = 40
export const PDF_LOGO_MAX_WIDTH_PT = 120

export type PdfLogoImage = {
  dataUrl: string
  format: "PNG" | "JPEG"
  widthPt: number
  heightPt: number
}

function loadImageElement(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error("Could not load logo image"))
    image.src = dataUrl
  })
}

async function rasterizeImageDataUrl(dataUrl: string): Promise<string> {
  const image = await loadImageElement(dataUrl)
  const canvas = document.createElement("canvas")
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight

  const context = canvas.getContext("2d")
  if (!context) {
    throw new Error("Could not prepare logo for PDF export")
  }

  context.drawImage(image, 0, 0)
  return canvas.toDataURL("image/png")
}

function getJsPdfImageFormat(dataUrl: string): "PNG" | "JPEG" | null {
  if (dataUrl.includes("image/png")) {
    return "PNG"
  }

  if (dataUrl.includes("image/jpeg") || dataUrl.includes("image/jpg")) {
    return "JPEG"
  }

  return null
}

export function scaleLogoDimensions(
  naturalWidth: number,
  naturalHeight: number,
  maxWidthPt: number = PDF_LOGO_MAX_WIDTH_PT
): { widthPt: number; heightPt: number } {
  if (naturalWidth <= 0 || naturalHeight <= 0) {
    return { widthPt: maxWidthPt, heightPt: maxWidthPt / 3.33 }
  }

  const widthPt = Math.min(maxWidthPt, naturalWidth)
  const heightPt = (naturalHeight / naturalWidth) * widthPt
  return { widthPt, heightPt }
}

export async function preparePdfLogoImage(dataUrl: string): Promise<PdfLogoImage | null> {
  try {
    let resolvedDataUrl = dataUrl
    let format = getJsPdfImageFormat(resolvedDataUrl)

    if (!format) {
      resolvedDataUrl = await rasterizeImageDataUrl(resolvedDataUrl)
      format = "PNG"
    }

    const image = await loadImageElement(resolvedDataUrl)
    const { widthPt, heightPt } = scaleLogoDimensions(image.naturalWidth, image.naturalHeight)

    return {
      dataUrl: resolvedDataUrl,
      format,
      widthPt,
      heightPt,
    }
  } catch {
    return null
  }
}
