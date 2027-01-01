import { describe, expect, test } from "vitest"
import { render, screen } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"

import { LinkButton } from "./link-button.tsx"

describe("LinkButton", () => {
  test("renders navigation arrow for page links", () => {
    render(
      <MemoryRouter>
        <LinkButton to="/manager/reports" variant="outline">
          Reports
        </LinkButton>
      </MemoryRouter>
    )

    expect(screen.getByRole("link", { name: /Reports/i })).toBeInTheDocument()
    expect(document.querySelector("svg.lucide-arrow-up-right")).toBeInTheDocument()
  })
})
