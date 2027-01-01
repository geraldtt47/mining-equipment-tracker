import { describe, expect, test, vi, afterEach } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"

import { AppSidebar } from "./app-sidebar.tsx"
import { SidebarProvider } from "@repo/ui/components/sidebar"
import { TooltipProvider } from "@repo/ui/components/tooltip"

const mockUseSession = vi.fn()
const mockUseAiSettingsQuery = vi.fn()

vi.mock("@/lib/auth-client.ts", () => ({
  authClient: {
    useSession: () => mockUseSession(),
  },
}))

vi.mock("@repo/domain-ai-analysis/api", () => ({
  useAiSettingsQuery: (...args: unknown[]) => mockUseAiSettingsQuery(...args),
}))

vi.mock("@repo/domain-hierarchy/api", () => ({
  useSitesQuery: () => ({
    data: [{ id: "site-1", name: "Plant", slug: "plant" }],
    isPending: false,
  }),
}))

vi.mock("@/components/site-switcher.tsx", () => ({
  SiteSwitcher: () => <div>Site switcher</div>,
}))

vi.mock("@/components/nav-user.tsx", () => ({
  NavUser: () => <div>Nav user</div>,
}))

function renderSidebar() {
  return render(
    <MemoryRouter initialEntries={["/manager/dashboard"]}>
      <TooltipProvider>
        <SidebarProvider>
          <AppSidebar />
        </SidebarProvider>
      </TooltipProvider>
    </MemoryRouter>
  )
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe("AppSidebar AI nav", () => {
  test("hides AI Analysis when aiEnabled is false", () => {
    mockUseSession.mockReturnValue({
      data: { user: { appRole: "MANAGER" } },
    })
    mockUseAiSettingsQuery.mockReturnValue({
      data: { settings: { aiEnabled: false, vectorizationStatus: "IDLE" } },
    })

    renderSidebar()

    expect(screen.queryByText("AI Analysis")).not.toBeInTheDocument()
  })

  test("shows AI Analysis when aiEnabled is true", () => {
    mockUseSession.mockReturnValue({
      data: { user: { appRole: "MANAGER" } },
    })
    mockUseAiSettingsQuery.mockReturnValue({
      data: { settings: { aiEnabled: true, vectorizationStatus: "COMPLETED" } },
    })

    renderSidebar()

    expect(screen.getByText("AI Analysis")).toBeInTheDocument()
  })

  test("does not fetch AI settings for artisan role", () => {
    mockUseSession.mockReturnValue({
      data: { user: { appRole: "ARTISAN" } },
    })
    mockUseAiSettingsQuery.mockReturnValue({
      data: undefined,
    })

    renderSidebar()

    expect(mockUseAiSettingsQuery).toHaveBeenCalledWith({
      pollWhileBusy: true,
      enabled: false,
    })
  })

  test("manager sees platform administration subset", () => {
    mockUseSession.mockReturnValue({
      data: { user: { appRole: "MANAGER" } },
    })
    mockUseAiSettingsQuery.mockReturnValue({
      data: { settings: { aiEnabled: false, vectorizationStatus: "IDLE" } },
    })

    renderSidebar()

    expect(screen.getByText("Platform Administration")).toBeInTheDocument()
    expect(screen.getByText("Mining Sites Setup")).toBeInTheDocument()
    expect(screen.getByText("Users & Access")).toBeInTheDocument()
    expect(screen.getByText("Audit Logs")).toBeInTheDocument()
    expect(screen.queryByText("Platform Overview")).not.toBeInTheDocument()
  })
})
