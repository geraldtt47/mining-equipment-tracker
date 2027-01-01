import { describe, expect, test, vi, afterEach } from "vitest"
import { cleanup, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { AdminSettingsPage } from "./settings-page"
import { renderWithProviders } from "../../../test/render-with-providers"

const mockUseSystemSettingsQuery = vi.fn()
const mockUseInspectionEvidenceSettingsQuery = vi.fn()
const mockUseUpdateSystemSettingsMutation = vi.fn()

vi.mock("@repo/domain-users/api", () => ({
  useSystemSettingsQuery: (...args: unknown[]) =>
    mockUseSystemSettingsQuery(...args),
  useInspectionEvidenceSettingsQuery: (...args: unknown[]) =>
    mockUseInspectionEvidenceSettingsQuery(...args),
  useUpdateSystemSettingsMutation: () => mockUseUpdateSystemSettingsMutation(),
}))

const systemSettings = {
  organization: {
    id: "org-1",
    name: "Valterra Mining",
    slug: "valterra-mining",
    timezone: "Africa/Johannesburg",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
  },
  exports: {
    exportLogoStorageKey: null,
  },
  platform: {
    databaseProvider: "postgres" as const,
    powersyncUrl: "http://localhost:8080",
    powersyncJwtConfigured: true,
    clientOrigin: "http://localhost:5173",
  },
  counts: {
    members: 12,
    sites: 3,
    activeSites: 2,
    pendingInvitations: 1,
  },
  features: {
    aiEnabled: true,
    vectorizationStatus: "COMPLETED",
  },
}

function mockLoadedSettingsPage() {
  mockUseSystemSettingsQuery.mockReturnValue({
    data: systemSettings,
    isPending: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  })
  mockUseInspectionEvidenceSettingsQuery.mockReturnValue({
    data: {
      requireBeforePhoto: true,
      requireAfterPhoto: false,
    },
    isPending: false,
  })
  mockUseUpdateSystemSettingsMutation.mockReturnValue({
    mutateAsync: vi.fn(),
    isPending: false,
  })
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe("AdminSettingsPage", () => {
  test("renders tabs before two-column hero with organization summary first", () => {
    mockLoadedSettingsPage()

    renderWithProviders(<AdminSettingsPage />)

    expect(
      screen.getByRole("heading", { name: "System Settings" })
    ).toBeInTheDocument()
    expect(screen.getByText("Administration")).toBeInTheDocument()

    const organizationTab = screen.getByRole("tab", { name: "Organization" })
    const overviewSection = screen.getByRole("region", {
      name: "Settings overview",
    })
    expect(
      organizationTab.compareDocumentPosition(overviewSection) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
    const sectionHeadings = within(overviewSection)
      .getAllByText(
        /^(Organization summary|Related admin pages|Feature flags)$/
      )
      .map((title) => title.textContent)

    expect(sectionHeadings).toEqual([
      "Organization summary",
      "Related admin pages",
      "Feature flags",
    ])
    expect(within(overviewSection).getByText("12")).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: "Platform overview" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: "AI settings" })
    ).toBeInTheDocument()
  })

  test("shows organization settings in the default tab", () => {
    mockLoadedSettingsPage()

    renderWithProviders(<AdminSettingsPage />)

    expect(screen.getByRole("tab", { name: "Organization" })).toHaveAttribute(
      "data-state",
      "active"
    )
    expect(screen.getByLabelText("Organization name")).toHaveValue(
      "Valterra Mining"
    )
  })

  test("switches to inspections, exports, and platform tabs", async () => {
    mockLoadedSettingsPage()
    const user = userEvent.setup()

    renderWithProviders(<AdminSettingsPage />)

    await user.click(screen.getByRole("tab", { name: "Inspections" }))
    expect(screen.getByText("Inspection evidence")).toBeInTheDocument()
    expect(
      screen.getByLabelText("Require before photo (scores 1–2)")
    ).toBeInTheDocument()

    await user.click(screen.getByRole("tab", { name: "Exports" }))
    expect(screen.getByText("Export logo")).toBeInTheDocument()
    expect(
      screen.getByText(/Recommended size: 400×120 px/i)
    ).toBeInTheDocument()

    await user.click(screen.getByRole("tab", { name: "Platform" }))
    expect(screen.getByText("Platform configuration")).toBeInTheDocument()
    expect(screen.getByText("http://localhost:8080")).toBeInTheDocument()
  })
})
