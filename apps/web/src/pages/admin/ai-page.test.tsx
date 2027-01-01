import { describe, expect, test, vi, afterEach } from "vitest"
import { cleanup, screen } from "@testing-library/react"

import { AdminAiPage } from "./ai-page.tsx"
import { renderWithProviders } from "../../../test/render-with-providers.tsx"

const mockUseAiSettingsQuery = vi.fn()
const mockUseAiActivateMutation = vi.fn()
const mockUseUpdateAiSettingsMutation = vi.fn()

vi.mock("@repo/domain-ai-analysis/api", () => ({
  useAiSettingsQuery: (...args: unknown[]) => mockUseAiSettingsQuery(...args),
  useAiActivateMutation: () => mockUseAiActivateMutation(),
  useUpdateAiSettingsMutation: () => mockUseUpdateAiSettingsMutation(),
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe("AdminAiPage", () => {
  test("shows vectorizationStatus badge when AI is disabled", () => {
    mockUseAiSettingsQuery.mockReturnValue({
      data: {
        settings: {
          aiEnabled: false,
          vectorizationStatus: "IDLE",
          lastVectorizedAt: null,
          scheduledAt: null,
        },
        allowedAnalysisModels: [],
      },
      isPending: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    })
    mockUseAiActivateMutation.mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    })
    mockUseUpdateAiSettingsMutation.mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    })

    renderWithProviders(<AdminAiPage />)

    expect(screen.getByText("Disabled")).toBeInTheDocument()
    expect(screen.getByText("IDLE")).toBeInTheDocument()
  })

  test("shows enabled badge when AI is on", () => {
    mockUseAiSettingsQuery.mockReturnValue({
      data: {
        settings: {
          aiEnabled: true,
          vectorizationStatus: "COMPLETED",
          lastVectorizedAt: null,
          scheduledAt: null,
        },
        allowedAnalysisModels: [],
      },
      isPending: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    })
    mockUseAiActivateMutation.mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    })
    mockUseUpdateAiSettingsMutation.mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    })

    renderWithProviders(<AdminAiPage />)

    expect(screen.getByText("Enabled")).toBeInTheDocument()
    expect(screen.getByText("COMPLETED")).toBeInTheDocument()
  })
})
