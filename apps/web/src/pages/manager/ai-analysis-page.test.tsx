import { describe, expect, test, vi, beforeEach } from "vitest"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter } from "react-router-dom"

import { ManagerAiAnalysisPage } from "./ai-analysis-page.tsx"

const mutateAsync = vi.fn()

vi.mock("@repo/domain-ai-analysis/api", () => ({
  useAiSettingsQuery: () => ({
    data: { settings: { aiEnabled: true } },
    isPending: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  }),
  useAiQueryMutation: () => ({
    mutateAsync,
    isPending: false,
  }),
}))

vi.mock("@repo/domain-hierarchy/api", () => ({
  useSectionsQuery: () => ({
    data: [{ id: "section-a", name: "Flotation Bank A" }],
  }),
  useSiteQuery: () => ({
    data: { name: "Valterra Plant" },
  }),
}))

vi.mock("@/lib/analytics/use-active-site-id.ts", () => ({
  useActiveSiteId: () => "site-1",
}))

describe("ManagerAiAnalysisPage", () => {
  beforeEach(() => {
    mutateAsync.mockReset()
    mutateAsync.mockResolvedValue({
      answer: "14 critical rotor inspections last month.",
    })
  })

  test("fills composer from prompt chip and disables send when empty", async () => {
    const user = userEvent.setup()

    render(
      <MemoryRouter>
        <ManagerAiAnalysisPage />
      </MemoryRouter>
    )

    expect(screen.getByRole("button", { name: "Send message" })).toBeDisabled()

    await user.click(screen.getByRole("button", { name: "Wear trends" }))

    expect(
      screen.getByDisplayValue("Show component wear trends for this quarter")
    ).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Send message" })).toBeEnabled()
  })

  test("submits query and appends assistant response", async () => {
    const user = userEvent.setup()

    render(
      <MemoryRouter>
        <ManagerAiAnalysisPage />
      </MemoryRouter>
    )

    await user.click(
      screen.getAllByRole("button", { name: "Critical rotor count" })[0]!
    )
    const sendButtons = screen.getAllByRole("button", { name: "Send message" })
    const enabledSendButton = sendButtons.find(
      (button) => !button.hasAttribute("disabled")
    )
    await user.click(enabledSendButton!)

    await waitFor(() => {
      expect(mutateAsync).toHaveBeenCalled()
    })

    expect(
      screen.getByText("14 critical rotor inspections last month.")
    ).toBeInTheDocument()
  })
})
