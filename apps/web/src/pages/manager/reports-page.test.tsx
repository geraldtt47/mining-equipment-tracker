import { describe, expect, test, vi, afterEach } from "vitest"
import { cleanup, screen, waitFor } from "@testing-library/react"

import { ManagerReportsPage } from "./reports-page.tsx"
import { renderWithProviders } from "../../../test/render-with-providers.tsx"
import { downloadCsv } from "@/lib/analytics/export-csv.ts"
import { downloadExcelTable } from "@/lib/analytics/export-xlsx.ts"
import { downloadPdfTable } from "@/lib/analytics/export-pdf.ts"

vi.mock("@/components/analytics/component-wear-chart.tsx", () => ({
  ComponentWearChart: () => <div>Wear chart</div>,
}))

vi.mock("@/lib/analytics/export-csv.ts", () => ({
  downloadCsv: vi.fn(),
}))

vi.mock("@/lib/analytics/export-xlsx.ts", () => ({
  downloadExcelTable: vi.fn(),
}))

vi.mock("@/lib/analytics/export-pdf.ts", () => ({
  downloadPdfTable: vi.fn(),
}))

vi.mock("@/lib/settings/resolve-export-logo.ts", () => ({
  resolveExportLogoDataUrl: vi.fn(async () => "data:image/png;base64,logo"),
}))

vi.mock("@repo/domain-users/api", () => ({
  useExportSettingsQuery: () => ({
    data: { exportLogoStorageKey: "exports/org/logo.png" },
  }),
}))

vi.mock("@repo/domain-inspections/api", () => ({
  useMediaViewMutation: () => ({
    mutateAsync: vi.fn(async () => ({
      viewUrl: "https://example.com/logo.png",
    })),
  }),
}))

vi.mock("@/lib/analytics/use-site-analytics.ts", () => ({
  useSiteAnalytics: () => ({
    site: { id: "site-1", name: "Plant A", slug: "plant-a" },
    sections: [
      {
        id: "sec-a",
        name: "A SECTION",
        sortOrder: 0,
        siteId: "site-1",
        description: null,
        createdAt: "",
        updatedAt: "",
      },
    ],
    cells: [{ id: "cell-1", cellNumber: "438FT02-3", sectionId: "sec-a" }],
    components: [
      { id: "draft", name: "Draft tube", sortOrder: 0, siteId: "site-1" },
    ],
    inspections: [
      {
        id: "insp-1",
        cellId: "cell-1",
        inspectionDate: "2026-08-01T00:00:00.000Z",
        status: "SUBMITTED",
      },
    ],
    items: [
      {
        inspectionId: "insp-1",
        componentId: "draft",
        score: 4,
        damageNotes: null,
      },
    ],
    sectionPivot: [
      {
        conditionKey: "adequate",
        label: "Condition Adequate",
        sectionCounts: { "sec-a": 1 },
        grandTotal: 1,
      },
    ],
    componentWear: [
      {
        componentId: "draft",
        componentName: "Draft tube",
        conditionCounts: {
          severelyDamaged: 0,
          longTermReplacement: 0,
          monitor: 0,
          adequate: 1,
          notInspected: 0,
        },
      },
    ],
    isPending: false,
  }),
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe("ManagerReportsPage", () => {
  test("export buttons trigger downloads with org logo", async () => {
    renderWithProviders(<ManagerReportsPage />)

    expect(
      screen.getByRole("button", { name: "Export CSV" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Export Excel" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Export PDF" })
    ).toBeInTheDocument()

    screen.getByRole("button", { name: "Export CSV" }).click()
    expect(downloadCsv).toHaveBeenCalled()

    screen.getByRole("button", { name: "Export Excel" }).click()
    await waitFor(() => {
      expect(downloadExcelTable).toHaveBeenCalledWith(
        expect.objectContaining({
          filename: "plant-a-inspections.xlsx",
          scoreColumnIndexes: [3],
          exportLogoDataUrl: "data:image/png;base64,logo",
        })
      )
    })

    screen.getByRole("button", { name: "Export PDF" }).click()
    await waitFor(() => {
      expect(downloadPdfTable).toHaveBeenCalledWith(
        expect.objectContaining({
          filename: "plant-a-inspections.pdf",
          exportLogoDataUrl: "data:image/png;base64,logo",
        })
      )
    })
  })
})
