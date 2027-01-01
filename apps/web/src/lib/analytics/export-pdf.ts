import { jsPDF } from "jspdf"
import autoTable from "jspdf-autotable"

import {
  PDF_LOGO_MARGIN_PT,
  preparePdfLogoImage,
} from "@/lib/inspections/pdf-logo.ts"
import {
  getScoreTextColor,
  getScoreFillColor,
} from "@repo/domain-inspections/services"

export async function downloadPdfTable(input: {
  filename: string
  title: string
  head: string[]
  body: string[][]
  scoreColumnIndexes?: number[]
  exportLogoDataUrl?: string | null
}): Promise<void> {
  const document = new jsPDF({
    orientation: "landscape",
    unit: "pt",
    format: "a4",
  })
  const scoreColumnSet = new Set(input.scoreColumnIndexes ?? [])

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

  document.setFontSize(14)
  document.text(input.title, PDF_LOGO_MARGIN_PT, contentStartY)

  autoTable(document, {
    startY: contentStartY + 16,
    head: [input.head],
    body: input.body,
    styles: { fontSize: 8, cellWidth: "wrap" },
    headStyles: { fillColor: [30, 41, 59] },
    didParseCell(data) {
      if (data.section !== "body" || !scoreColumnSet.has(data.column.index)) {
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

      const fillColor = getScoreFillColor(score)
      data.cell.styles.fillColor = fillColor
      data.cell.styles.textColor = getScoreTextColor(score)
    },
  })

  document.save(input.filename)
}
