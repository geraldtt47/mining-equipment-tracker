import { describe, expect, test, vi, afterEach } from "vitest"
import { cleanup, screen } from "@testing-library/react"

import { ManagerDashboardPage } from "./dashboard-page.tsx"
import { renderWithProviders } from "../../../test/render-with-providers.tsx"

vi.mock("@/lib/analytics/use-site-analytics.ts", () => ({
  useSiteAnalytics: () => ({
    siteId: "site-1",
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
    heatMapCells: [
      {
        cellId: "cell-1",
        cellNumber: "438FT02-3",
        sectionId: "sec-a",
        inspectionId: "insp-1",
        lastInspectionDate: "2026-08-01T00:00:00.000Z",
        worstScore: 4,
      },
    ],
    kpis: {
      plantHealthPercent: 100,
      criticalAlertCount: 0,
      shiftCompletionPercent: 100,
      inspectedCellCount: 1,
      totalCellCount: 1,
    },
    isPending: false,
  }),
}))

afterEach(() => {
  cleanup()
})

describe("ManagerDashboardPage", () => {
  test("renders loaded KPI and heat map", () => {
    renderWithProviders(<ManagerDashboardPage />)

    expect(screen.getByText("Plant A")).toBeInTheDocument()
    expect(screen.getByText("Plant Health")).toBeInTheDocument()
    expect(screen.getByText("438FT02-3")).toBeInTheDocument()
  })
})
