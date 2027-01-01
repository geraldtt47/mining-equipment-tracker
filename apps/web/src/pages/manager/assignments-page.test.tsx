import { describe, expect, test, vi, afterEach } from "vitest"
import { cleanup, screen } from "@testing-library/react"

import { ManagerAssignmentsPage } from "./assignments-page.tsx"
import { renderWithProviders } from "../../../test/render-with-providers.tsx"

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

vi.mock("@/hooks/use-assignment-work-items.ts", () => ({
  useAssignmentWorkItems: () => ({
    workItems: mockWorkItems,
    unassignedCells: [
      {
        cell: {
          id: "cell-2",
          cellNumber: "440FT01-5",
          cellType: "STANDARD",
          imageUrl: null,
          sectionId: "section-1",
        },
        sectionName: "A SECTION",
        siteId: "site-1",
        siteName: "Northam Platinum",
        sectionId: "section-1",
      },
    ],
    sites: [{ id: "site-1", name: "Northam Platinum" }],
    sections: [{ id: "section-1", name: "A SECTION", siteId: "site-1" }],
    cells: [],
    artisans: [
      {
        id: "artisan-1",
        name: "Bongani Khumalo",
        email: "bongani.khumalo@mining-demo.example.com",
        appRole: "ARTISAN",
        canCreateSites: false,
        archivedAt: null,
        accessRevoked: false,
      },
    ],
    users: [],
    isPending: false,
  }),
}))

vi.mock("@repo/domain-assignments/api", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@repo/domain-assignments/api")>()
  return {
    ...actual,
    useDeleteAssignmentMutation: () => ({
      mutateAsync: vi.fn(),
      isPending: false,
    }),
    useCreateAssignmentMutation: () => ({
      mutateAsync: vi.fn(),
      isPending: false,
    }),
  }
})

describe("ManagerAssignmentsPage", () => {
  afterEach(() => {
    cleanup()
  })

  test("renders assignment queue with manager controls", () => {
    renderWithProviders(<ManagerAssignmentsPage />)

    expect(screen.getByText("Shift Assignments")).toBeInTheDocument()
    expect(screen.getByText("440FT01-4")).toBeInTheDocument()
    expect(
      screen.getByText(
        (_, element) =>
          element?.tagName === "P" &&
          element.textContent === "Assigned Artisan: Bongani Khumalo"
      )
    ).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Unassign" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Reassign" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Assign" })).toBeInTheDocument()
    expect(screen.queryByText("Critical")).not.toBeInTheDocument()
    expect(screen.queryByText("Severely Damaged")).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Remove" })
    ).not.toBeInTheDocument()
    expect(screen.getByText("All Cells")).toBeInTheDocument()
  })
})
