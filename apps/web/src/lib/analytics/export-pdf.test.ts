import { describe, expect, test, vi } from "vitest"

import { downloadPdfTable } from "./export-pdf"
import { PDF_LOGO_MARGIN_PT } from "@/lib/inspections/pdf-logo"

const save = vi.fn()
const addImage = vi.fn()
const text = vi.fn()

vi.mock("jspdf", () => ({
  jsPDF: class MockJsPdf {
    setFontSize = vi.fn()
    text = text
    addImage = addImage
    save = save
  },
}))

vi.mock("jspdf-autotable", () => ({
  default: vi.fn(),
}))

vi.mock("@/lib/inspections/pdf-logo.ts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/inspections/pdf-logo.ts")>()
  return {
    ...actual,
    preparePdfLogoImage: vi.fn(async () => ({
      dataUrl: "data:image/png;base64,logo",
      format: "PNG" as const,
      widthPt: 120,
      heightPt: 36,
    })),
  }
})

describe("downloadPdfTable", () => {
  test("saves PDF without logo using default title position", async () => {
    text.mockClear()
    addImage.mockClear()

    await downloadPdfTable({
      filename: "plant-a-inspections.pdf",
      title: "Plant A inspections",
      head: ["Date", "Section"],
      body: [["2026-08-01", "A SECTION"]],
    })

    expect(save).toHaveBeenCalledWith("plant-a-inspections.pdf")
    expect(addImage).not.toHaveBeenCalled()
    expect(text).toHaveBeenCalledWith("Plant A inspections", PDF_LOGO_MARGIN_PT, PDF_LOGO_MARGIN_PT)
  })

  test("places export logo at the top-left when provided", async () => {
    text.mockClear()
    addImage.mockClear()

    await downloadPdfTable({
      filename: "plant-a-inspections.pdf",
      title: "Plant A inspections",
      head: ["Date", "Section"],
      body: [["2026-08-01", "A SECTION"]],
      exportLogoDataUrl: "data:image/png;base64,logo",
    })

    expect(addImage).toHaveBeenCalledWith(
      "data:image/png;base64,logo",
      "PNG",
      PDF_LOGO_MARGIN_PT,
      PDF_LOGO_MARGIN_PT,
      120,
      36
    )
    expect(text).toHaveBeenCalledWith(
      "Plant A inspections",
      PDF_LOGO_MARGIN_PT,
      PDF_LOGO_MARGIN_PT + 36 + 16
    )
  })
})
