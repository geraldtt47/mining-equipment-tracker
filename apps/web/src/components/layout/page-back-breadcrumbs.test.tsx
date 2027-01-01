import { describe, expect, test, afterEach } from "vitest"
import { cleanup, screen } from "@testing-library/react"
import {
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@repo/ui/components/breadcrumb"

import { PageBackBreadcrumbs } from "./page-back-breadcrumbs.tsx"
import { renderWithProviders } from "../../../test/render-with-providers.tsx"

afterEach(() => {
  cleanup()
})

describe("PageBackBreadcrumbs", () => {
  test("renders back link with separator and breadcrumb trail", () => {
    renderWithProviders(
      <PageBackBreadcrumbs backTo="/admin/users">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbPage>User profile</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </PageBackBreadcrumbs>
    )

    const backLink = screen.getByRole("link", { name: "Back" })
    expect(backLink).toBeVisible()
    expect(backLink).toHaveAttribute("href", "/admin/users")
    expect(screen.getByText("|")).toBeVisible()
    expect(screen.getByText("User profile")).toBeVisible()
    expect(screen.getByRole("navigation", { name: "breadcrumb" })).toBeVisible()
  })
})
