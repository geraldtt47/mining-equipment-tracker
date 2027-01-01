import { afterEach, beforeAll, describe, expect, test, vi } from "vitest"
import { cleanup, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { BreakdownDialog } from "./breakdown-dialog.tsx"
import { renderWithProviders } from "../../../test/render-with-providers.tsx"

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

vi.stubGlobal("ResizeObserver", ResizeObserverMock)

Element.prototype.scrollIntoView = vi.fn()

vi.mock("@/lib/powersync/compress-image.ts", () => ({
  compressImageToWebp: vi.fn(),
}))

vi.mock("@repo/shared/http", () => ({
  apiRequest: vi.fn(),
  HeadlessApiError: class HeadlessApiError extends Error {},
}))

vi.mock("@repo/domain-users/api", () => ({
  useUsersQuery: () => ({
    data: [
      {
        id: "artisan-1",
        name: "Bongani Khumalo",
        email: "bongani.khumalo@mining-demo.example.com",
        appRole: "ARTISAN",
        canCreateSites: false,
        archivedAt: null,
        accessRevoked: false,
      },
    ],
    isPending: false,
  }),
}))

const sampleComponents = [
  {
    id: "comp-1",
    name: "Disperser Hood",
    siteId: "site-1",
    sortOrder: 0,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "comp-2",
    name: "Rotor",
    siteId: "site-1",
    sortOrder: 1,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
]

function renderBreakdownDialog() {
  return renderWithProviders(
    <BreakdownDialog
      cellId="cell-1"
      components={sampleComponents}
      isPending={false}
      onOpenChange={vi.fn()}
      onSubmit={vi.fn()}
      open
    />
  )
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

beforeAll(() => {
  class ResizeObserverMock {
    observe() {}
    unobserve() {}
    disconnect() {}
  }

  vi.stubGlobal("ResizeObserver", ResizeObserverMock)
  Element.prototype.scrollIntoView = vi.fn()
})

describe("BreakdownDialog", () => {
  test("renders labeled fields for the incident form", () => {
    renderBreakdownDialog()

    expect(screen.getByLabelText("Breakdown Type")).toBeInTheDocument()
    expect(screen.getByLabelText("Component")).toBeInTheDocument()
    expect(screen.getByLabelText("Description")).toBeInTheDocument()
    expect(screen.getByLabelText("Incident Start")).toBeInTheDocument()
    expect(screen.getByLabelText("Incident End")).toBeInTheDocument()
    expect(screen.getByText("Fitter Artisan")).toBeInTheDocument()
    expect(screen.getByText("Select fitter artisan")).toBeInTheDocument()
    expect(screen.getByText("Spare Availability")).toBeInTheDocument()
    expect(screen.getByLabelText("Incident Photo")).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Submit Incident" })
    ).toBeDisabled()
  })

  test("renders searchable component combobox with optional placeholder", () => {
    renderBreakdownDialog()

    expect(screen.getByLabelText("Component")).toHaveTextContent(
      "Select component (optional)"
    )
  })

  test("keeps Description as the last field before submit", () => {
    renderBreakdownDialog()

    const descriptionField = screen
      .getByLabelText("Description")
      .closest("[data-slot='field']")
    const submitButton = screen.getByRole("button", { name: "Submit Incident" })

    expect(descriptionField).toBeTruthy()
    expect(
      descriptionField!.compareDocumentPosition(submitButton) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
  })

  test("selects a component from the searchable list", async () => {
    const user = userEvent.setup()
    renderBreakdownDialog()

    await user.click(screen.getByLabelText("Component"))
    await user.click(screen.getByRole("option", { name: "Rotor" }))

    expect(screen.getByLabelText("Component")).toHaveTextContent("Rotor")
  })

  test("clears component selection with None option", async () => {
    const user = userEvent.setup()
    renderBreakdownDialog()

    const componentCombobox = screen.getByLabelText("Component")
    await user.click(componentCombobox)
    await user.click(screen.getByRole("option", { name: "Rotor" }))
    await user.click(componentCombobox)
    await user.click(screen.getByRole("option", { name: "None" }))

    expect(
      within(screen.getByRole("dialog")).getByLabelText("Component")
    ).toHaveTextContent("Select component (optional)")
  })
})
