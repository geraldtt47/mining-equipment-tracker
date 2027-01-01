import { describe, expect, test, vi, afterEach } from "vitest"
import userEvent from "@testing-library/user-event"
import { cleanup, screen } from "@testing-library/react"

import { AddSectionDialog } from "./add-section-dialog.tsx"
import { renderWithProviders } from "../../../test/render-with-providers.tsx"

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe("AddSectionDialog", () => {
  test("shows validation error when section name is empty", async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()

    renderWithProviders(
      <AddSectionDialog
        onOpenChange={vi.fn()}
        onSubmit={onSubmit}
        open
      />
    )

    await user.click(screen.getByRole("button", { name: "Add Section" }))

    expect(await screen.findByText("Section name is required")).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })
})
