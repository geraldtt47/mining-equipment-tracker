import { describe, expect, test, vi, afterEach } from "vitest"
import { cleanup, screen } from "@testing-library/react"

import { AdminOverviewPage } from "./overview-page.tsx"
import { renderWithProviders } from "../../../test/render-with-providers.tsx"

vi.mock("@repo/domain-hierarchy/api", () => ({
  usePlatformOverviewQuery: () => ({
    data: {
      sites: [
        {
          site: {
            id: "site-1",
            name: "Valterra Platinum",
            slug: "valterra-platinum",
            organizationId: "org-1",
            archivedAt: null,
            createdAt: "2026-01-01T00:00:00.000Z",
            updatedAt: "2026-01-01T00:00:00.000Z",
          },
          sectionCount: 2,
          cellCount: 18,
        },
      ],
      totalSections: 2,
      totalCells: 18,
      users: [],
      assignments: [{ id: "assignment-1" }],
      userCounts: { admin: 1, manager: 2, artisan: 4, total: 7 },
    },
    isPending: false,
    isError: false,
  }),
}))

afterEach(() => {
  cleanup()
})

describe("AdminOverviewPage", () => {
  test("renders platform stats and seeded site summary", () => {
    renderWithProviders(<AdminOverviewPage />)

    expect(
      screen.getByRole("heading", { name: "Platform Overview" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: "Valterra Platinum" })
    ).toBeInTheDocument()
    expect(screen.getByText("2 managers · 4 artisans")).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: "Users & Access" })
    ).toBeInTheDocument()
  })
})
