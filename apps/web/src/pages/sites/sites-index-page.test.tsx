import { describe, expect, test, vi, afterEach } from "vitest"
import { cleanup, screen } from "@testing-library/react"

import { SitesIndexPage } from "./sites-index-page.tsx"
import { renderWithProviders } from "../../../test/render-with-providers.tsx"

vi.mock("@/lib/auth-client.ts", () => ({
  authClient: {
    useSession: () => ({
      data: {
        user: { appRole: "ADMIN", canCreateSites: false },
      },
    }),
  },
}))

vi.mock("@repo/domain-hierarchy/api", () => ({
  useSitesQuery: () => ({ data: [], isPending: false }),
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

afterEach(() => {
  cleanup()
})

describe("SitesIndexPage", () => {
  test("shows empty state when there are no sites", () => {
    renderWithProviders(<SitesIndexPage />)

    expect(screen.getByText("No Mining Sites")).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: "Browse Mining Sites" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: "Open Mining Sites Setup" })
    ).toBeInTheDocument()
  })
})
