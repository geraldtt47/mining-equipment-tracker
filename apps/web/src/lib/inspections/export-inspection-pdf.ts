import { jsPDF } from "jspdf"
import autoTable from "jspdf-autotable"

import type {
  InspectionItemRow,
  InspectionPhotoRow,
} from "@/lib/powersync/inspection-repo"
import {
  PDF_LOGO_MARGIN_PT,
  preparePdfLogoImage,
} from "@/lib/inspections/pdf-logo.ts"
import type { ComponentTemplateDto } from "@repo/domain-hierarchy/schemas"
import {
  getConditionLabel,
  getScoreFillColor,
  getScoreTextColor,
  isDamagingScore,
} from "@repo/domain-inspections/services"

type ExportInspectionPdfInput = {
  filename: string
  siteName: string
  sectionName: string
  cellNumber: string
  artisanName: string
  inspectionDate: string
  status: string
  components: ComponentTemplateDto[]
  items: InspectionItemRow[]
  photos: InspectionPhotoRow[]
  exportLogoDataUrl?: string | null
  resolvePhotoDataUrl?: (storageKey: string) => Promise<string | null>
}

async function fetchImageDataUrl(url: string): Promise<string | null> {
  try {
    const response = await fetch(url)
    if (!response.ok) {
      return null
    }

    const blob = await response.blob()
    return await new Promise((resolve) => {
      const reader = new FileReader()
      reader.onloadend = () => {
        resolve(typeof reader.result === "string" ? reader.result : null)
      }
      reader.readAsDataURL(blob)
    })
  } catch {
    return null
  }
}

export async function exportInspectionPdf(
  input: ExportInspectionPdfInput
): Promise<void> {
  const document = new jsPDF({
    orientation: "landscape",
    unit: "pt",
    format: "a4",
  })
  const formattedDate = new Date(input.inspectionDate).toLocaleString()
  const itemsByComponentId = new Map(
    input.items.map((item) => [item.component_id, item])
  )
  const photosByComponentId = new Map<string, InspectionPhotoRow[]>()

  for (const photo of input.photos) {
    const existing = photosByComponentId.get(photo.component_id) ?? []
    existing.push(photo)
    photosByComponentId.set(photo.component_id, existing)
  }

  let contentStartY = PDF_LOGO_MARGIN_PT

  if (input.exportLogoDataUrl) {
    const logo = await preparePdfLogoImage(input.exportLogoDataUrl)
    if (logo) {
      document.addImage(
        logo.dataUrl,
        logo.format,
        PDF_LOGO_MARGIN_PT,
        PDF_LOGO_MARGIN_PT,
        logo.widthPt,
        logo.heightPt
      )
      contentStartY = PDF_LOGO_MARGIN_PT + logo.heightPt + 16
    }
  }

  document.setFontSize(16)
  document.text(
    `Inspection Report — ${input.cellNumber}`,
    PDF_LOGO_MARGIN_PT,
    contentStartY
  )
  document.setFontSize(10)
  document.text(
    `Site: ${input.siteName}`,
    PDF_LOGO_MARGIN_PT,
    contentStartY + 18
  )
  document.text(
    `Section: ${input.sectionName}`,
    PDF_LOGO_MARGIN_PT,
    contentStartY + 30
  )
  document.text(
    `Date: ${formattedDate}`,
    PDF_LOGO_MARGIN_PT,
    contentStartY + 42
  )
  document.text(
    `Artisan: ${input.artisanName}`,
    PDF_LOGO_MARGIN_PT,
    contentStartY + 54
  )
  document.text(
    `Status: ${input.status}`,
    PDF_LOGO_MARGIN_PT,
    contentStartY + 66
  )

  const head = input.components.map((component) => component.name)
  const body = [
    input.components.map((component) => {
      const score = itemsByComponentId.get(component.id)?.score
      return score == null ? "" : String(score)
    }),
  ]

  autoTable(document, {
    startY: contentStartY + 80,
    head: [head],
    body,
    styles: { fontSize: 8, cellWidth: "wrap" },
    headStyles: { fillColor: [30, 41, 59] },
    didParseCell(data) {
      if (data.section !== "body") {
        return
      }

      const rawScore = data.cell.raw
      const score =
        typeof rawScore === "string" && rawScore.trim().length > 0
          ? Number.parseInt(rawScore, 10)
          : null

      if (score == null || !Number.isFinite(score)) {
        return
      }

      data.cell.styles.fillColor = getScoreFillColor(score)
      data.cell.styles.textColor = getScoreTextColor(score)
    },
  })

  let cursorY =
    (document as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? 140
  cursorY += 24

  document.setFontSize(12)
  document.text("Component evidence", PDF_LOGO_MARGIN_PT, cursorY)
  cursorY += 16

  for (const component of input.components) {
    const item = itemsByComponentId.get(component.id)
    const score = item?.score ?? 0

    if (!isDamagingScore(score)) {
      continue
    }

    if (cursorY > 500) {
      document.addPage()
      cursorY = PDF_LOGO_MARGIN_PT
    }

    document.setFontSize(11)
    document.text(
      `${component.name} — ${score} · ${getConditionLabel(score)}`,
      PDF_LOGO_MARGIN_PT,
      cursorY
    )
    cursorY += 14

    const notes = item?.damage_notes?.trim()
    if (notes) {
      document.setFontSize(9)
      const wrappedNotes = document.splitTextToSize(
        `Damage notes: ${notes}`,
        760
      )
      document.text(wrappedNotes, PDF_LOGO_MARGIN_PT, cursorY)
      cursorY += wrappedNotes.length * 12 + 8
    }

    const componentPhotos = (
      photosByComponentId.get(component.id) ?? []
    ).filter((photo) => photo.storage_key.length > 0)
    const beforePhotos = componentPhotos.filter(
      (photo) => (photo.phase ?? "BEFORE") === "BEFORE"
    )
    const afterPhotos = componentPhotos.filter(
      (photo) => (photo.phase ?? "BEFORE") === "AFTER"
    )

    for (const [label, phasePhotos] of [
      ["Before", beforePhotos],
      ["After", afterPhotos],
    ] as const) {
      for (const photo of phasePhotos.slice(0, 2)) {
        if (!input.resolvePhotoDataUrl) {
          break
        }

        const dataUrl = await input.resolvePhotoDataUrl(photo.storage_key)
        if (!dataUrl) {
          continue
        }

        if (cursorY > 420) {
          document.addPage()
          cursorY = PDF_LOGO_MARGIN_PT
        }

        document.setFontSize(9)
        document.text(`${label} photo`, PDF_LOGO_MARGIN_PT, cursorY)
        cursorY += 12

        const format = dataUrl.includes("image/png") ? "PNG" : "JPEG"
        document.addImage(
          dataUrl,
          format,
          PDF_LOGO_MARGIN_PT,
          cursorY,
          180,
          120
        )
        cursorY += 130
      }
    }

    cursorY += 12
  }

  document.save(input.filename)
}

export async function resolvePhotoDataUrlFromViewUrl(
  viewUrl: string
): Promise<string | null> {
  return fetchImageDataUrl(viewUrl)
}
