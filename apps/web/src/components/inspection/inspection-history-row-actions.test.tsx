import { describe, expect, test, vi } from "vitest"
import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { InspectionHistoryRowActions } from "./inspection-history-row-actions"
import { renderWithProviders } from "../../../test/render-with-providers"

const { discardDraftInspection } = vi.hoisted(() => ({
  discardDraftInspection: vi.fn(async () => undefined),
}))

vi.mock("@/lib/powersync/inspection-repo", async () => {
  const actual = await vi.importActual<typeof import("@/lib/powersync/inspection-repo")>(
    "@/lib/powersync/inspection-repo"
  )

  return {
    ...actual,
    discardDraftInspection,
  }
})

vi.mock("@/lib/powersync/powersync-context", () => ({
  usePowerSyncDb: () => ({ execute: vi.fn() }),
}))

vi.mock("@/lib/auth-client", () => ({
  authClient: {
    useSession: () => ({
      data: {
        user: { id: "artisan-a", appRole: "ARTISAN" },
      },
    }),
  },
}))

vi.mock("@/lib/toast.ts", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

const draftRow = {
  inspection: {
    id: "insp-draft",
    cell_id: "cell-1",
    artisan_id: "artisan-a",
    inspection_date: "2026-08-22T13:10:43.000Z",
    status: "DRAFT" as const,
    organization_id: "org-1",
    created_at: "2026-08-22T13:10:43.000Z",
    updated_at: "2026-08-22T13:10:43.000Z",
  },
  cellNumber: "440FT01-1",
  siteId: "site-1",
  siteName: "North Plant",
  sectionName: "Flotation Bank A",
  worstScore: null,
}

describe("InspectionHistoryRowActions", () => {
  test("aligns draft actions to the end and discards after confirmation", async () => {
    const user = userEvent.setup()
    discardDraftInspection.mockClear()

    const { container } = renderWithProviders(
      <InspectionHistoryRowActions row={draftRow} userId="artisan-a" />
    )

    const actionsContainer = container.querySelector(".justify-end")
    expect(actionsContainer).not.toBeNull()
    const continueLink = screen.getByRole("link", { name: "Continue" })
    const discardButton = screen.getByRole("button", {
      name: "Discard draft inspection for 440FT01-1",
    })
    expect(continueLink).toBeVisible()
    expect(discardButton).toBeVisible()
    expect(continueLink.className).toContain("h-8")
    expect(discardButton).toHaveAttribute("data-size", "icon-sm")

    await user.click(discardButton)
    expect(screen.getByRole("alertdialog")).toBeVisible()
    expect(screen.getByText("Discard draft inspection?")).toBeVisible()

    await user.click(screen.getByRole("button", { name: "Discard draft" }))

    await waitFor(() => {
      expect(discardDraftInspection).toHaveBeenCalledWith({
        database: expect.any(Object),
        inspectionId: "insp-draft",
        artisanId: "artisan-a",
      })
    })
  })
})
