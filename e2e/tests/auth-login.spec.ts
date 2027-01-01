import { expect, test } from "@playwright/test"

import { getRoleHomePath, loginAs } from "../lib/auth-fixtures"

test.describe("Auth login and role redirects", () => {
  test("redirects unauthenticated users to login", async ({ page }) => {
    await page.goto("/admin/overview")
    await expect(page).toHaveURL(/\/login/)
  })

  test("admin login redirects to admin overview", async ({ page }) => {
    await loginAs(page, "ADMIN")
    await expect(page.getByRole("heading", { name: "Platform Overview" })).toBeVisible()
  })

  test("manager login redirects to manager dashboard", async ({ page }) => {
    await loginAs(page, "MANAGER")
    await expect(page.getByRole("heading", { name: "Site Dashboard" })).toBeVisible({
      timeout: 30_000,
    })
  })

  test("artisan login redirects to assignments", async ({ page }) => {
    await loginAs(page, "ARTISAN")
    await expect(page.getByRole("heading", { name: "Shift Assignments" })).toBeVisible({
      timeout: 30_000,
    })
  })

  test("tablet viewport keeps touch-friendly login controls", async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 })
    await page.goto("/login")

    const loginButton = page.getByRole("button", { name: "Login" })
    await expect(loginButton).toBeVisible()
    await expect(loginButton).toHaveClass(/min-h-11/)
  })

  test("wrong password shows error", async ({ page }) => {
    await page.goto("/login")
    await page.locator("#email").fill("admin@admin.com")
    await page.locator("#password").fill("wrong-password")
    await page.getByRole("button", { name: "Login" }).click()
    await expect(page.getByRole("alert")).toBeVisible()
    await expect(page).toHaveURL(/\/login/)
  })

  test("protected role home paths match role matrix", async ({ page }) => {
    for (const role of ["ADMIN", "MANAGER", "ARTISAN"] as const) {
      await loginAs(page, role)
      await expect(page).toHaveURL(new RegExp(`${getRoleHomePath(role).replace(/\//g, "\\/")}`))
      await page.context().clearCookies()
    }
  })
})
