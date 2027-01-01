import { describe, expect, test, vi } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach } from "vitest"

import { InspectionPhotoAttachments } from "./inspection-photo-attachments"

afterEach(() => {
  cleanup()
})

describe("InspectionPhotoAttachments", () => {
  test("renders phase label and forwards selected file with phase", async () => {
    const user = userEvent.setup()
    const onPhotoSelected = vi.fn()

    render(
      <InspectionPhotoAttachments
        componentId="rotor"
        label="Before"
        onPhotoRemoved={vi.fn()}
        onPhotoSelected={onPhotoSelected}
        phase="BEFORE"
        photoStates={{}}
        photos={[]}
      />
    )

    expect(screen.getByText("Before")).toBeInTheDocument()

    const fileInput = document.querySelector('input[type="file"]')
    expect(fileInput).toBeTruthy()
    if (!(fileInput instanceof HTMLInputElement)) {
      throw new Error("Expected file input")
    }

    const file = new File(["pixels"], "damage.jpg", { type: "image/jpeg" })
    await user.upload(fileInput, file)

    expect(onPhotoSelected).toHaveBeenCalledWith("rotor", file, "BEFORE")
  })

  test("renders add photo card before uploaded photos", () => {
    render(
      <InspectionPhotoAttachments
        componentId="rotor"
        label="Before"
        onPhotoRemoved={vi.fn()}
        onPhotoSelected={vi.fn()}
        phase="BEFORE"
        photoStates={{
          "photo-1": {
            status: "done",
            componentId: "rotor",
            fileName: "damage.webp",
          },
        }}
        photos={[{ id: "photo-1", fileName: "damage.webp" }]}
      />
    )

    const group = document.querySelector('[data-slot="attachment-group"]')
    const attachments = group?.querySelectorAll('[data-slot="attachment"]')
    expect(attachments?.[0]).toHaveTextContent("Add photo")
    expect(attachments?.[1]).toHaveTextContent("damage.webp")
  })
})
