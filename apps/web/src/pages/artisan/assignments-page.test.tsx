import { describe, expect, test, vi, afterEach } from "vitest"
import { cleanup, screen } from "@testing-library/react"

import { ArtisanAssignmentsPage } from "./assignments-page"
import { renderWithProviders } from "../../../test/render-with-providers"

const mockWorkItems = [
  {
    assignmentId: "assignment-1",
    userId: "artisan-1",
    siteId: "site-1",
    siteName: "Northam Platinum",
    sectionId: "section-1",
    sectionName: "A SECTION",
    cellId: "cell-1",
    cellNumber: "440FT01-4",
    cellType: "STANDARD" as const,
    imageUrl: null,
    worstScore: 2,
    lastInspectionDate: "2026-08-01T00:00:00.000Z",
    scope: "cell" as const,
    artisanName: "Bongani Khumalo",
    artisanEmail: "bongani.khumalo@mining-demo.example.com",
  },
]

vi.mock("@/hooks/use-assignment-work-items", () => ({
  useAssignmentWorkItems: () => ({
    workItems: mockWorkItems,
    unassignedCells: [],
    sites: [
      {
        id: "site-1",
        name: "Northam Platinum",
        slug: "northam-platinum",
        organizationId: "org-1",
        archivedAt: null,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    ],
    sections: [{ id: "section-1", name: "A SECTION", siteId: "site-1" }],
    cells: [],
    artisans: [],
    users: [],
    isPending: false,
  }),
}))

describe("ArtisanAssignmentsPage", () => {
  afterEach(() => {
    cleanup()
  })

  test("renders run-sheet ledger with search and section filter", () => {
    renderWithProviders(<ArtisanAssignmentsPage />)

    expect(screen.getByText("Shift Assignments")).toBeInTheDocument()
    expect(screen.getByText("Cell No.")).toBeInTheDocument()
    expect(screen.getByText("Section")).toBeInTheDocument()
    expect(
      screen.getByPlaceholderText("Search cells or sections…")
    ).toBeInTheDocument()
    expect(screen.getByRole("combobox")).toBeInTheDocument()
    expect(screen.getByText("440FT01-4")).toBeInTheDocument()
    expect(screen.getByText("A SECTION")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Open" })).toBeInTheDocument()
    expect(screen.queryByText("Critical")).not.toBeInTheDocument()
    expect(screen.queryByText("Due")).not.toBeInTheDocument()
    expect(screen.queryByText("Long-term Replacement")).not.toBeInTheDocument()
  })
})
