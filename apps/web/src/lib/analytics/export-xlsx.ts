import ExcelJS from "exceljs"

import {
  PDF_LOGO_MARGIN_PT,
  preparePdfLogoImage,
  type PdfLogoImage,
} from "@/lib/inspections/pdf-logo.ts"
import {
  getConditionLabel,
  getScoreFillColor,
  getScoreTextColor,
} from "@repo/domain-inspections/services"

const HEADER_FILL_RGB: [number, number, number] = [30, 41, 59]
const HEADER_FONT_RGB: [number, number, number] = [255, 255, 255]
const LEGEND_SCORES = [1, 2, 3, 4, 5, 6] as const
const PT_TO_PX = 96 / 72

export type ExcelTableExportInput = {
  filename: string
  title: string
  head: string[]
  body: string[][]
  scoreColumnIndexes?: number[]
  exportLogoDataUrl?: string | null
}

export function rgbToExcelArgb([red, green, blue]: [
  number,
  number,
  number,
]): string {
  const toHex = (value: number) =>
    value.toString(16).padStart(2, "0").toUpperCase()
  return `FF${toHex(red)}${toHex(green)}${toHex(blue)}`
}

export function dataUrlToExcelImageBase64(dataUrl: string): {
  base64: string
  extension: "png" | "jpeg"
} | null {
  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg);base64,(.+)$/i)
  if (!match) {
    return null
  }

  const imageType = match[1].toLowerCase()
  const extension = imageType === "jpg" ? "jpeg" : (imageType as "png" | "jpeg")

  return {
    base64: match[2],
    extension,
  }
}

export function parseScoreCellValue(raw: string): number | null {
  if (raw.trim().length === 0) {
    return null
  }

  const score = Number.parseInt(raw, 10)
  return Number.isFinite(score) ? score : null
}

export function getScoreExcelFillArgb(
  score: number | null | undefined
): string {
  return rgbToExcelArgb(getScoreFillColor(score))
}

export function getScoreExcelFontArgb(
  score: number | null | undefined
): string {
  return rgbToExcelArgb(getScoreTextColor(score))
}

function applySolidFill(
  cell: ExcelJS.Cell,
  fillRgb: [number, number, number],
  fontRgb: [number, number, number]
): void {
  cell.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: rgbToExcelArgb(fillRgb) },
  }
  cell.font = { color: { argb: rgbToExcelArgb(fontRgb) } }
}

function applyScoreCellStyle(cell: ExcelJS.Cell, rawValue: string): void {
  const score = parseScoreCellValue(rawValue)
  applySolidFill(cell, getScoreFillColor(score), getScoreTextColor(score))
}

function buildLegendSheet(workbook: ExcelJS.Workbook): void {
  const sheet = workbook.addWorksheet("Legend")
  sheet.columns = [
    { header: "Score", key: "score", width: 10 },
    { header: "Condition", key: "condition", width: 42 },
  ]

  const headerRow = sheet.getRow(1)
  applySolidFill(headerRow.getCell(1), HEADER_FILL_RGB, HEADER_FONT_RGB)
  applySolidFill(headerRow.getCell(2), HEADER_FILL_RGB, HEADER_FONT_RGB)
  headerRow.getCell(1).value = "Score"
  headerRow.getCell(2).value = "Condition"
  headerRow.font = {
    bold: true,
    color: { argb: rgbToExcelArgb(HEADER_FONT_RGB) },
  }

  for (const [index, score] of LEGEND_SCORES.entries()) {
    const row = sheet.getRow(index + 2)
    row.getCell(1).value = score
    row.getCell(2).value = getConditionLabel(score)
    applyScoreCellStyle(row.getCell(1), String(score))
    row.getCell(2).font = { color: { argb: "FF000000" } }
  }

  sheet.views = [{ state: "frozen", ySplit: 1 }]
}

function addLogoToSheet(
  workbook: ExcelJS.Workbook,
  sheet: ExcelJS.Worksheet,
  logo: PdfLogoImage
): void {
  const imageData = dataUrlToExcelImageBase64(logo.dataUrl)
  if (!imageData) {
    return
  }

  const imageId = workbook.addImage({
    base64: imageData.base64,
    extension: imageData.extension,
  })

  const logoHeightPx = logo.heightPt * PT_TO_PX
  const logoWidthPx = logo.widthPt * PT_TO_PX
  const marginPx = PDF_LOGO_MARGIN_PT * PT_TO_PX

  sheet.addImage(imageId, {
    tl: { col: 0, row: 0 },
    ext: { width: logoWidthPx, height: logoHeightPx },
    editAs: "oneCell",
  })

  sheet.getRow(1).height = logoHeightPx + marginPx / 2
}

async function buildInspectionsSheet(
  workbook: ExcelJS.Workbook,
  input: ExcelTableExportInput
): Promise<void> {
  const sheet = workbook.addWorksheet("Inspections")
  const scoreColumnSet = new Set(input.scoreColumnIndexes ?? [])

  let logo: PdfLogoImage | null = null
  if (input.exportLogoDataUrl) {
    logo = await preparePdfLogoImage(input.exportLogoDataUrl)
  }

  const titleRowIndex = logo ? 2 : 1
  const headerRowIndex = logo ? 3 : 2
  const firstDataRowIndex = logo ? 4 : 3
  const freezeRowCount = logo ? 3 : 2

  if (logo) {
    addLogoToSheet(workbook, sheet, logo)
  }

  sheet.mergeCells(titleRowIndex, 1, titleRowIndex, input.head.length)
  const titleCell = sheet.getCell(titleRowIndex, 1)
  titleCell.value = input.title
  titleCell.font = { bold: true, size: 14 }

  const headerRow = sheet.getRow(headerRowIndex)
  for (const [columnIndex, headerLabel] of input.head.entries()) {
    const cell = headerRow.getCell(columnIndex + 1)
    cell.value = headerLabel
    applySolidFill(cell, HEADER_FILL_RGB, HEADER_FONT_RGB)
    cell.font = { bold: true, color: { argb: rgbToExcelArgb(HEADER_FONT_RGB) } }
    cell.alignment = { vertical: "middle", horizontal: "center" }
  }

  for (const [rowIndex, rowValues] of input.body.entries()) {
    const row = sheet.getRow(rowIndex + firstDataRowIndex)

    for (const [columnIndex, cellValue] of rowValues.entries()) {
      const cell = row.getCell(columnIndex + 1)
      cell.value = cellValue

      if (scoreColumnSet.has(columnIndex)) {
        applyScoreCellStyle(cell, cellValue)
        cell.alignment = { horizontal: "center", vertical: "middle" }
      }
    }
  }

  for (const [columnIndex, headerLabel] of input.head.entries()) {
    const column = sheet.getColumn(columnIndex + 1)
    const maxDataLength = input.body.reduce((longest, rowValues) => {
      const valueLength = (rowValues[columnIndex] ?? "").length
      return Math.max(longest, valueLength)
    }, headerLabel.length)
    column.width = Math.min(Math.max(maxDataLength + 2, 10), 28)
  }

  sheet.views = [{ state: "frozen", ySplit: freezeRowCount }]
}

function triggerBrowserDownload(buffer: ArrayBuffer, filename: string): void {
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export async function downloadExcelTable(
  input: ExcelTableExportInput
): Promise<void> {
  const workbook = new ExcelJS.Workbook()
  workbook.creator = "ConMon"
  workbook.created = new Date()

  await buildInspectionsSheet(workbook, input)
  buildLegendSheet(workbook)

  const buffer = await workbook.xlsx.writeBuffer()
  triggerBrowserDownload(buffer, input.filename)
}
