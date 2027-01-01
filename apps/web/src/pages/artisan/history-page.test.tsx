import { describe, expect, test, vi } from "vitest"
import { screen } from "@testing-library/react"

import { ArtisanHistoryPage } from "./history-page"
import { renderWithProviders } from "../../../test/render-with-providers"

vi.mock("@/hooks/use-artisan-inspection-history", () => ({
  useArtisanInspectionHistory: () => ({
    userId: "artisan-a",
    rows: [
      {
        inspection: {
          id: "insp-1",
          cell_id: "cell-1",
          artisan_id: "artisan-a",
          inspection_date: "2026-08-22T13:10:43.000Z",
          status: "SUBMITTED",
          created_at: "2026-08-22T13:10:43.000Z",
          updated_at: "2026-08-22T13:10:43.000Z",
        },
        cellNumber: "440FT01-1",
        siteId: "site-1",
        siteName: "North Plant",
        sectionName: "Flotation Bank A",
        worstScore: 2,
      },
    ],
    isPending: false,
    isEmpty: false,
  }),
}))

vi.mock("@/lib/auth-client", () => ({
  authClient: {
    useSession: () => ({
      data: {
        user: { id: "artisan-a", appRole: "ARTISAN" },
      },
    }),
  },
}))

describe("ArtisanHistoryPage", () => {
  test("renders ledger table with Date, Cell No., and Status columns", () => {
    renderWithProviders(<ArtisanHistoryPage />)

    expect(screen.getByRole("heading", { name: "Inspection History" })).toBeVisible()
    expect(screen.getByRole("columnheader", { name: "Date" })).toBeVisible()
    expect(screen.getByRole("columnheader", { name: "Cell No." })).toBeVisible()
    expect(screen.getByRole("columnheader", { name: "Status" })).toBeVisible()
    expect(screen.getByRole("columnheader", { name: "Actions" })).toBeVisible()
    expect(screen.getByText("440FT01-1")).toBeVisible()
    expect(screen.getByText("Submitted")).toBeVisible()
  })
})
