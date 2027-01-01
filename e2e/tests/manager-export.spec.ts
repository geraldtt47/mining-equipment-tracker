import { expect, test } from "@playwright/test"

import { loginAs } from "../lib/auth-fixtures"
import { seedE2eSubmittedInspection } from "../lib/seed-e2e-data"
import { selectMiningSite, waitForSyncReady } from "../lib/site-fixtures"

test.describe("Manager analytics and export", () => {
  test.beforeAll(async () => {
    await seedE2eSubmittedInspection()
  })
  test("manager sees heat map on dashboard", async ({ page }) => {
    test.setTimeout(90_000)

    await loginAs(page, "MANAGER")
    await waitForSyncReady(page)
    await selectMiningSite(page)

    await expect(page.getByRole("heading", { name: "Site Dashboard" })).toBeVisible({
      timeout: 30_000,
    })
    await expect(page.getByText("A SECTION")).toBeVisible({ timeout: 30_000 })
  })

  test("manager exports CSV from reports page", async ({ page }) => {
    test.setTimeout(90_000)

    await loginAs(page, "MANAGER")
    await waitForSyncReady(page)
    await selectMiningSite(page)

    await page.goto("/manager/reports")
    await expect(page.getByRole("button", { name: "Export CSV" })).toBeVisible({
      timeout: 30_000,
    })

    const downloadPromise = page.waitForEvent("download")
    await page.getByRole("button", { name: "Export CSV" }).click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toMatch(/\.csv$/i)
  })

  test("manager exports Excel from reports page", async ({ page }) => {
    test.setTimeout(90_000)

    await loginAs(page, "MANAGER")
    await waitForSyncReady(page)
    await selectMiningSite(page)

    await page.goto("/manager/reports")
    await expect(page.getByRole("button", { name: "Export Excel" })).toBeVisible({
      timeout: 30_000,
    })

    const downloadPromise = page.waitForEvent("download")
    await page.getByRole("button", { name: "Export Excel" }).click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toMatch(/\.xlsx$/i)
  })
})
