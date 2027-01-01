import { describe, expect, test, vi, afterEach } from "vitest"
import { cleanup, screen } from "@testing-library/react"

import { AdminMiningSitesPage } from "./mining-sites-page.tsx"
import { renderWithProviders } from "../../../test/render-with-providers.tsx"

vi.mock("@/lib/auth-client.ts", () => ({
  authClient: {
    useSession: () => ({
      data: {
        user: { appRole: "ADMIN", canCreateSites: true },
      },
    }),
  },
}))

vi.mock("@/hooks/use-site-crud-dialogs.ts", () => ({
  useSiteCrudDialogs: () => ({
    openAddDialog: vi.fn(),
    isAddOpen: false,
    setIsAddOpen: vi.fn(),
    siteName: "",
    setSiteName: vi.fn(),
    editSiteId: null,
    setEditSiteId: vi.fn(),
    editSiteName: "",
    setEditSiteName: vi.fn(),
    archiveTarget: null,
    setArchiveTarget: vi.fn(),
    deleteTarget: null,
    setDeleteTarget: vi.fn(),
    deleteConfirmName: "",
    setDeleteConfirmName: vi.fn(),
    createSiteMutation: { isPending: false },
    updateSiteMutation: { isPending: false },
    handleCreateSite: vi.fn(),
    handleUpdateSite: vi.fn(),
    handleArchiveSite: vi.fn(),
    handleDeleteSite: vi.fn(),
    handleRestoreSite: vi.fn(),
  }),
}))

vi.mock("@/components/sites/site-crud-dialogs.tsx", () => ({
  SiteCrudDialogs: () => null,
}))

vi.mock("@repo/domain-hierarchy/api", () => ({
  useSitesRegistryQuery: () => ({
    data: {
      sites: [
        {
          id: "site-1",
          name: "Valterra Platinum",
          slug: "valterra-platinum",
          organizationId: "org-1",
          archivedAt: null,
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
          sectionCount: 2,
          cellCount: 4,
        },
      ],
      pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
    },
    isPending: false,
    isError: false,
  }),
}))

afterEach(() => {
  cleanup()
})

describe("AdminMiningSitesPage", () => {
  test("renders registry table with view action link", () => {
    renderWithProviders(<AdminMiningSitesPage />)

    expect(
      screen.getByRole("heading", { name: "Mining Sites Setup" })
    ).toBeInTheDocument()
    expect(screen.getByText("Valterra Platinum")).toBeInTheDocument()
    expect(
      screen.getByRole("link", {
        name: "View operations for Valterra Platinum",
      })
    ).toHaveAttribute("href", "/sites/site-1")
  })
})
