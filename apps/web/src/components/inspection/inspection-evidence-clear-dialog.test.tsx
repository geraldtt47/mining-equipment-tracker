import { describe, expect, test, vi } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach } from "vitest"

import { InspectionEvidenceClearDialog } from "./inspection-evidence-clear-dialog.tsx"

afterEach(() => {
  cleanup()
})

describe("InspectionEvidenceClearDialog", () => {
  test("renders confirmation copy and actions", () => {
    render(
      <InspectionEvidenceClearDialog
        onConfirm={vi.fn()}
        onOpenChange={vi.fn()}
        open
      />
    )

    expect(screen.getByText("Clear damage evidence?")).toBeInTheDocument()
    expect(
      screen.getByText(
        "Changing this score will remove damage notes and photos for this component."
      )
    ).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Clear and continue" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument()
  })

  test("calls onConfirm when clear action is clicked", async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()

    render(
      <InspectionEvidenceClearDialog
        onConfirm={onConfirm}
        onOpenChange={vi.fn()}
        open
      />
    )

    await user.click(screen.getByRole("button", { name: "Clear and continue" }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })
})
