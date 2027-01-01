import { describe, expect, test, vi, beforeEach, afterEach } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter, Route, Routes } from "react-router-dom"
import { SidebarProvider } from "@repo/ui/components/sidebar"

import { SiteSwitcher } from "./site-switcher.tsx"
import { setStoredSiteId } from "@/lib/selected-site.ts"

const sites = [
  { id: "site-a", name: "Valterra Plant", slug: "valterra", archivedAt: null },
  { id: "site-b", name: "North Ridge", slug: "north-ridge", archivedAt: null },
]

vi.mock("@/hooks/use-local-hierarchy.ts", () => ({
  useLocalSites: () => ({
    sites,
    isPending: false,
    source: "powersync",
  }),
}))

vi.mock("@/lib/auth-client.ts", () => ({
  authClient: {
    useSession: () => ({
      data: { user: { appRole: "MANAGER" } },
    }),
  },
}))

vi.mock("@/hooks/use-site-crud-dialogs.ts", () => ({
  useSiteCrudDialogs: () => ({
    openAddDialog: vi.fn(),
    isAddOpen: false,
    isEditOpen: false,
    isArchiveOpen: false,
    isDeleteOpen: false,
    selectedSite: null,
    closeAddDialog: vi.fn(),
    closeEditDialog: vi.fn(),
    closeArchiveDialog: vi.fn(),
    closeDeleteDialog: vi.fn(),
    handleCreate: vi.fn(),
    handleUpdate: vi.fn(),
    handleArchive: vi.fn(),
    handleRestore: vi.fn(),
    handleDelete: vi.fn(),
    isCreating: false,
    isUpdating: false,
    isArchiving: false,
    isDeleting: false,
  }),
}))

vi.mock("@/components/sites/site-crud-dialogs.tsx", () => ({
  SiteCrudDialogs: () => null,
}))

function renderSwitcher(initialRoute = "/manager/dashboard") {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <SidebarProvider>
        <Routes>
          <Route path="/sites/:siteId" element={<SiteSwitcher />} />
          <Route path="*" element={<SiteSwitcher />} />
        </Routes>
      </SidebarProvider>
    </MemoryRouter>
  )
}

describe("SiteSwitcher", () => {
  beforeEach(() => {
    localStorage.clear()
    setStoredSiteId("site-a")
  })

  afterEach(() => {
    cleanup()
  })

  test("shows stored site when not on a /sites route", () => {
    renderSwitcher()

    expect(screen.getByText("Valterra Plant")).toBeInTheDocument()
    expect(screen.getByText("valterra")).toBeInTheDocument()
  })

  test("updates displayed site after switching selection", async () => {
    const user = userEvent.setup()
    renderSwitcher()

    const triggerButtons = screen.getAllByRole("button", { name: /Valterra Plant/i })
    await user.click(triggerButtons[0]!)
    await user.click(screen.getByRole("menuitem", { name: /North Ridge/i }))

    expect(screen.getByText("North Ridge")).toBeInTheDocument()
    expect(screen.getByText("north-ridge")).toBeInTheDocument()
  })

  test("follows route site on /sites/:siteId pages", () => {
    renderSwitcher("/sites/site-b")

    expect(screen.getByText("North Ridge")).toBeInTheDocument()
    expect(screen.getByText("north-ridge")).toBeInTheDocument()
  })
})
