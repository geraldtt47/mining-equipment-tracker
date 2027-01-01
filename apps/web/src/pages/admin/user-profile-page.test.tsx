import { describe, expect, test, vi, afterEach } from "vitest"
import { cleanup, screen } from "@testing-library/react"

import { AdminUserProfilePage } from "./user-profile-page.tsx"
import { renderWithProviders } from "../../../test/render-with-providers.tsx"

vi.mock("react-router-dom", async () => {
  const actual =
    await vi.importActual<typeof import("react-router-dom")>("react-router-dom")
  return {
    ...actual,
    useParams: () => ({ userId: "user-artisan" }),
  }
})

vi.mock("@/lib/auth-client.ts", () => ({
  authClient: {
    useSession: () => ({
      data: {
        user: { id: "user-admin", appRole: "ADMIN", canCreateSites: false },
      },
    }),
  },
}))

vi.mock("@repo/domain-users/api", () => ({
  useUserProfileQuery: () => ({
    isPending: false,
    isError: false,
    data: {
      id: "user-artisan",
      name: "Bongani Khumalo",
      email: "bongani@example.com",
      appRole: "ARTISAN",
      canCreateSites: false,
      image: null,
      archivedAt: null,
      accessRevoked: false,
      memberSince: "2026-01-01T00:00:00.000Z",
      assignments: [],
      siteManagers: [
        {
          siteId: "site-1",
          siteName: "North Plant",
          managers: [
            {
              id: "user-manager",
              name: "Site Manager",
              email: "manager@example.com",
            },
          ],
        },
      ],
      workSummary: {
        inspectionsSubmitted: 4,
        breakdownReportsFiled: 1,
        sitesInspected: 2,
        cellsInspected: 3,
      },
    },
  }),
  useUserWorkQuery: () => ({
    isPending: false,
    data: {
      items: [
        {
          id: "inspection-1",
          type: "inspection",
          date: "2026-02-01T10:00:00.000Z",
          siteId: "site-1",
          siteName: "North Plant",
          cellId: "cell-1",
          cellNumber: "440FT01-1",
          status: "SUBMITTED",
        },
      ],
      pagination: {
        page: 1,
        pageSize: 20,
        total: 1,
        totalPages: 1,
      },
    },
  }),
  useArchiveUserMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useRestoreUserMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useRevokeUserAccessMutation: () => ({
    mutateAsync: vi.fn(),
    isPending: false,
  }),
  useRestoreUserAccessMutation: () => ({
    mutateAsync: vi.fn(),
    isPending: false,
  }),
}))

afterEach(() => {
  cleanup()
})

describe("AdminUserProfilePage", () => {
  test("renders profile summary and recent work", () => {
    renderWithProviders(<AdminUserProfilePage />)

    const backLink = screen.getByRole("link", { name: "Back" })
    expect(backLink).toBeVisible()
    expect(backLink).toHaveAttribute("href", "/admin/users")

    expect(screen.getByText("bongani@example.com")).toBeVisible()
    expect(screen.getByText("Mining sites inspected")).toBeVisible()
    expect(screen.getByText("Cells inspected")).toBeVisible()
    expect(screen.getByText("4")).toBeVisible()
    expect(screen.getByText("1")).toBeVisible()
    expect(screen.getByText("2")).toBeVisible()
    expect(screen.getByText("3")).toBeVisible()
    expect(screen.getByText("Submitted inspections")).toBeVisible()
    expect(screen.getByText("Breakdown reports")).toBeVisible()
    expect(screen.getByText("Reports to")).toBeVisible()
    expect(screen.getByText("Assigned site manager")).toBeVisible()
    expect(screen.getByLabelText("Site manager oversight")).toBeVisible()
    expect(screen.getByText("Recent work")).toBeVisible()
    expect(screen.getByText("SUBMITTED")).toBeVisible()
    expect(screen.getByRole("button", { name: "Archive" })).toBeVisible()
  })
})
