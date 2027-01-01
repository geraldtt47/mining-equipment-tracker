import { expect, test } from "@playwright/test"

import { loginAs } from "../lib/auth-fixtures"
import {
  clearE2eHierarchy,
  seedE2eCellAssignment,
  seedE2eHierarchy,
} from "../lib/seed-e2e-data"

test.describe("Admin hierarchy CRUD", () => {
  test.afterAll(async () => {
    await seedE2eHierarchy()
    await seedE2eCellAssignment()
  })

  test("admin creates site, section, and flotation cell", async ({ page }) => {
    test.setTimeout(90_000)

    await clearE2eHierarchy()
    await loginAs(page, "ADMIN")

    await page.goto("/admin/mining-sites")
    await page.getByRole("button", { name: "Add Mining Site" }).click()
    await page.getByLabel("Site Name").fill("E2E Plant")
    await page.getByRole("button", { name: "Create Site" }).click()

    await expect(page.getByRole("heading", { name: "E2E Plant" })).toBeVisible({
      timeout: 15_000,
    })
    await page.getByRole("link", { name: "Configure site" }).click()
    await expect(page).toHaveURL(/\/admin\/mining-sites\/[^/]+/)

    await page.getByRole("button", { name: "Add Section" }).click()
    await page.getByLabel("Section Name").fill("E2E Section")
    await page.getByLabel("Section Description").fill("Created by Playwright")
    await page.getByRole("button", { name: "Add Section" }).click()
    await expect(page.getByRole("tab", { name: "E2E Section" })).toBeVisible()

    await page.getByRole("button", { name: "Add Flotation Cell" }).click()
    await page.getByLabel("Cell Name").fill("E2E-CELL-01")
    await page.getByRole("button", { name: "Save Cell" }).click()

    await expect(page.getByText("E2E-CELL-01")).toBeVisible()
  })
})

test.describe("Sidebar navigation split", () => {
  test("manager sees operations and platform administration groups at tablet width", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 768, height: 1024 })
    await loginAs(page, "MANAGER")

    const sidebar = page.locator('[data-slot="sidebar"]')

    await expect(page.getByText("Site Operations")).toBeVisible()
    await expect(sidebar.getByRole("link", { name: "Mining Sites", exact: true })).toBeVisible()
    await expect(page.getByText("Platform Administration")).toBeVisible()
    await expect(page.getByRole("link", { name: "Mining Sites Setup" })).toBeVisible()
    await expect(page.getByRole("link", { name: "Audit Logs" })).toBeVisible()
  })

  test("operations mining sites registry is read-only at mobile width", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await loginAs(page, "MANAGER")

    await page.goto("/operations/mining-sites")
    await expect(page.getByRole("heading", { name: "Mining Sites" })).toBeVisible()
    await expect(page.getByRole("button", { name: "Add Mining Site" })).toHaveCount(0)
  })
})
