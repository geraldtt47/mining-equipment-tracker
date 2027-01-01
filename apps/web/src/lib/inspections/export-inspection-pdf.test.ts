import { describe, expect, test, vi } from "vitest"

import { exportInspectionPdf } from "./export-inspection-pdf"
import { PDF_LOGO_MARGIN_PT } from "./pdf-logo"

const mockRotorComponent = {
  id: "rotor",
  name: "Rotor",
  siteId: "site-1",
  sortOrder: 1,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
}

const save = vi.fn()
const addImage = vi.fn()
const text = vi.fn()

vi.mock("jspdf", () => ({
  jsPDF: class MockJsPdf {
    setFontSize = vi.fn()
    text = text
    splitTextToSize = vi.fn(() => ["Damage notes: Wear visible"])
    addImage = addImage
    addPage = vi.fn()
    save = save
  },
}))

vi.mock("jspdf-autotable", () => ({
  default: vi.fn((document: { lastAutoTable?: { finalY: number } }) => {
    document.lastAutoTable = { finalY: 180 }
  }),
}))

vi.mock("./pdf-logo", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./pdf-logo")>()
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

describe("exportInspectionPdf", () => {
  test("builds and saves a PDF without throwing", async () => {
    await exportInspectionPdf({
      filename: "438FT03-inspection-2026-08-22.pdf",
      siteName: "North Plant",
      sectionName: "Flotation Bank A",
      cellNumber: "438FT03",
      artisanName: "Sipho Mahlangu",
      inspectionDate: "2026-08-22T12:00:00.000Z",
      status: "SUBMITTED",
      components: [mockRotorComponent],
      items: [
        {
          id: "item-1",
          inspection_id: "insp-1",
          component_id: "rotor",
          score: 2,
          damage_notes: "Wear visible",
        },
      ],
      photos: [],
    })

    expect(save).toHaveBeenCalledWith("438FT03-inspection-2026-08-22.pdf")
  })

  test("places export logo at the top-left when provided", async () => {
    addImage.mockClear()
    text.mockClear()

    await exportInspectionPdf({
      filename: "438FT03-inspection-2026-08-22.pdf",
      siteName: "North Plant",
      sectionName: "Flotation Bank A",
      cellNumber: "438FT03",
      artisanName: "Sipho Mahlangu",
      inspectionDate: "2026-08-22T12:00:00.000Z",
      status: "SUBMITTED",
      components: [mockRotorComponent],
      items: [],
      photos: [],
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
      "Inspection Report — 438FT03",
      PDF_LOGO_MARGIN_PT,
      PDF_LOGO_MARGIN_PT + 36 + 16
    )
  })
})
