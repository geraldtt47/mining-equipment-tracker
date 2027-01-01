import { describe, expect, test, vi } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach } from "vitest"

import { InspectionSheet } from "./inspection-sheet"

afterEach(() => {
  cleanup()
})

const components = [
  {
    id: "rotor",
    name: "Rotor",
    sortOrder: 0,
    siteId: "s1",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "hood",
    name: "Hood",
    sortOrder: 1,
    siteId: "s1",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
]

const baseProps = {
  components,
  isBusy: false,
  items: [
    {
      id: "item-1",
      inspection_id: "insp-1",
      component_id: "rotor",
      score: 4,
      damage_notes: null,
    },
    {
      id: "item-2",
      inspection_id: "insp-1",
      component_id: "hood",
      score: 0,
      damage_notes: null,
    },
  ],
  cellNumber: "440FT01-4",
  onDiscard: vi.fn(),
  onNotesChange: vi.fn(),
  onOpenChange: vi.fn(),
  onPhotoRemoved: vi.fn(),
  onPhotoSelected: vi.fn(),
  onSaveDraft: vi.fn(),
  onScoreChange: vi.fn(),
  onSubmit: vi.fn(),
  open: true,
  photos: [],
  photoStates: {},
  validationIssues: [],
  showValidation: false,
  lockedComponentId: null,
  lockedMissingPhase: null,
}

describe("InspectionSheet", () => {
  test("expands photo field when score is 2 and keeps submit clickable", async () => {
    const user = userEvent.setup()
    const onScoreChange = vi.fn()

    render(
      <InspectionSheet
        {...baseProps}
        canSubmit={false}
        items={[
          {
            id: "item-1",
            inspection_id: "insp-1",
            component_id: "rotor",
            score: 4,
            damage_notes: null,
          },
        ]}
        onScoreChange={onScoreChange}
        components={[components[0]!]}
      />
    )

    expect(
      screen.queryByPlaceholderText("Damage Notes")
    ).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Submit" })).toBeEnabled()

    await user.click(
      screen.getByRole("button", { name: /2 Long-term Replacement/i })
    )
    expect(onScoreChange).toHaveBeenCalledWith("item-1", 2)
  })

  test("de-selects score when the same button is clicked again", async () => {
    const user = userEvent.setup()
    const onScoreChange = vi.fn()

    render(
      <InspectionSheet
        {...baseProps}
        canSubmit={false}
        components={[components[0]!]}
        items={[
          {
            id: "item-1",
            inspection_id: "insp-1",
            component_id: "rotor",
            score: 4,
            damage_notes: null,
          },
        ]}
        onScoreChange={onScoreChange}
      />
    )

    await user.click(screen.getByRole("button", { name: /4 Adequate/i }))
    expect(onScoreChange).toHaveBeenCalledWith("item-1", 0)
  })

  test("switches score when a different button is clicked", async () => {
    const user = userEvent.setup()
    const onScoreChange = vi.fn()

    render(
      <InspectionSheet
        {...baseProps}
        canSubmit={false}
        components={[components[0]!]}
        items={[
          {
            id: "item-1",
            inspection_id: "insp-1",
            component_id: "rotor",
            score: 4,
            damage_notes: null,
          },
        ]}
        onScoreChange={onScoreChange}
      />
    )

    await user.click(screen.getByRole("button", { name: /3 Monitor/i }))
    expect(onScoreChange).toHaveBeenCalledWith("item-1", 3)
  })

  test("uses wide sheet width that overrides default sm:max-w-sm cap", () => {
    render(
      <InspectionSheet
        {...baseProps}
        canSubmit={false}
        components={[components[0]!]}
        items={[
          {
            id: "item-1",
            inspection_id: "insp-1",
            component_id: "rotor",
            score: 4,
            damage_notes: null,
          },
        ]}
      />
    )

    const sheet = screen.getByRole("dialog")
    expect(sheet.className).toMatch(/data-\[side=right\]:sm:w-\[34rem\]/)
    expect(sheet.className).toMatch(
      /data-\[side=right\]:sm:max-w-\[min\(34rem,90vw\)\]/
    )
    expect(sheet.className).not.toMatch(/data-\[side=right\]:sm:max-w-sm/)
  })

  test("renders selected score legend caption below the score row", () => {
    render(
      <InspectionSheet
        {...baseProps}
        canSubmit={false}
        components={[components[0]!]}
        items={[
          {
            id: "item-1",
            inspection_id: "insp-1",
            component_id: "rotor",
            score: 4,
            damage_notes: null,
          },
        ]}
      />
    )

    const rotorSection = screen
      .getByRole("heading", { name: "Rotor" })
      .closest("section")
    expect(rotorSection).toHaveTextContent("Adequate")
    expect(rotorSection).not.toHaveTextContent("Severely Damaged")
  })

  test("shows unset score caption when score is 0", () => {
    render(
      <InspectionSheet
        {...baseProps}
        canSubmit={false}
        components={[components[0]!]}
        items={[
          {
            id: "item-1",
            inspection_id: "insp-1",
            component_id: "rotor",
            score: 0,
            damage_notes: null,
          },
        ]}
      />
    )

    expect(screen.getByText("Select a score")).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { pressed: true })
    ).not.toBeInTheDocument()
  })

  test("shows validation errors and red border when showValidation is true", () => {
    render(
      <InspectionSheet
        {...baseProps}
        canSubmit={false}
        showValidation
        validationIssues={[
          {
            componentId: "hood",
            message: "Select a score for every component",
          },
        ]}
      />
    )

    const hoodSection = screen
      .getByRole("heading", { name: "Hood" })
      .closest("section")
    expect(hoodSection).toHaveClass("border-destructive")
    expect(
      screen.getByText("Select a score for every component")
    ).toBeInTheDocument()
  })

  test("locks other sections when lockedComponentId is set", () => {
    render(
      <InspectionSheet
        {...baseProps}
        canSubmit={false}
        items={[
          {
            id: "item-1",
            inspection_id: "insp-1",
            component_id: "rotor",
            score: 2,
            damage_notes: null,
          },
          {
            id: "item-2",
            inspection_id: "insp-1",
            component_id: "hood",
            score: 4,
            damage_notes: null,
          },
        ]}
        lockedComponentId="rotor"
        lockedMissingPhase="BEFORE"
      />
    )

    const hoodSection = screen
      .getByRole("heading", { name: "Hood" })
      .closest("section")
    expect(hoodSection).toHaveClass("pointer-events-none")
    expect(
      screen.getByText(
        "Add a Before photo before continuing to other components"
      )
    ).toBeInTheDocument()
  })

  test("shows before and after photo rows when score is 2", () => {
    render(
      <InspectionSheet
        {...baseProps}
        canSubmit
        components={[components[0]!]}
        items={[
          {
            id: "item-1",
            inspection_id: "insp-1",
            component_id: "rotor",
            score: 2,
            damage_notes: "",
          },
        ]}
      />
    )

    expect(screen.getByText("Before")).toBeInTheDocument()
    expect(screen.getByText("After")).toBeInTheDocument()
    expect(
      screen.getAllByLabelText(/Add (before|after) inspection photo/i)
    ).toHaveLength(2)
    expect(document.querySelector('[data-slot="separator"]')).toBeTruthy()
  })

  test("shows photo capture when score is already 1", () => {
    render(
      <InspectionSheet
        {...baseProps}
        canSubmit
        components={[components[0]!]}
        items={[
          {
            id: "item-1",
            inspection_id: "insp-1",
            component_id: "rotor",
            score: 1,
            damage_notes: "Cracked",
          },
        ]}
        photos={[
          {
            id: "p1",
            inspection_id: "insp-1",
            component_id: "rotor",
            phase: "BEFORE",
            storage_key: "inspections/a.webp",
            thumbnail_key: null,
          },
          {
            id: "p2",
            inspection_id: "insp-1",
            component_id: "rotor",
            phase: "AFTER",
            storage_key: "inspections/b.webp",
            thumbnail_key: null,
          },
        ]}
        photoStates={{
          p1: {
            status: "done",
            componentId: "rotor",
            phase: "BEFORE",
            fileName: "a.webp",
            previewUrl: "blob:preview",
          },
          p2: {
            status: "done",
            componentId: "rotor",
            phase: "AFTER",
            fileName: "b.webp",
            previewUrl: "blob:preview-2",
          },
        }}
      />
    )

    expect(screen.getByPlaceholderText("Damage Notes")).toBeInTheDocument()
    expect(screen.getAllByText("Uploaded")).toHaveLength(2)
    expect(screen.getByRole("button", { name: "Submit" })).toBeEnabled()
  })

  test("asks for confirmation before discarding the draft", async () => {
    const user = userEvent.setup()
    const onDiscard = vi.fn()

    render(
      <InspectionSheet {...baseProps} canSubmit={false} onDiscard={onDiscard} />
    )

    const footerButtons = screen
      .getAllByRole("button")
      .map((button) => button.textContent)
      .filter(
        (label) =>
          label === "Discard" || label === "Save Draft" || label === "Submit"
      )
    expect(footerButtons).toEqual(["Discard", "Save Draft", "Submit"])

    await user.click(screen.getByRole("button", { name: "Discard" }))
    expect(
      screen.getByRole("heading", { name: "Discard draft inspection?" })
    ).toBeInTheDocument()
    expect(onDiscard).not.toHaveBeenCalled()

    await user.click(screen.getByRole("button", { name: "Discard draft" }))
    expect(onDiscard).toHaveBeenCalledOnce()
  })
})
