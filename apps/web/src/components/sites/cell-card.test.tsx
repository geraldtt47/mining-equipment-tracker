import { describe, expect, test, afterEach } from "vitest"
import { cleanup, screen } from "@testing-library/react"

import { CellCard } from "./cell-card.tsx"
import { renderWithProviders } from "../../../test/render-with-providers.tsx"

afterEach(() => {
  cleanup()
})

describe("CellCard", () => {
  test("renders last inspection placeholder", () => {
    renderWithProviders(
      <CellCard
        siteId="site-1"
        onEdit={() => undefined}
        cell={{
          id: "cell-1",
          cellNumber: "440FT01-1",
          cellType: "STANDARD",
          description: null,
          imageUrl: null,
          sectionId: "section-1",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }}
      />
    )

    expect(screen.getByText("440FT01-1")).toBeInTheDocument()
    expect(screen.getByText("Last Inspection:")).toBeInTheDocument()
    expect(screen.getByText("Not recorded")).toBeInTheDocument()
    expect(screen.getByRole("img", { name: "Flotation cell 440FT01-1 — Standard Cell" })).toHaveAttribute(
      "src",
      "/images/flotation-cells/standard-flotation-cell.jpg"
    )
  })
})
