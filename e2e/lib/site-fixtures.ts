import { expect, type Page } from "@playwright/test"

export const e2eReferenceSiteName = "Valterra Platinum"

export async function waitForSyncReady(page: Page): Promise<void> {
  await expect(page.getByText("Online & Synced")).toBeVisible({ timeout: 60_000 })
}

export async function selectMiningSite(page: Page, siteName = e2eReferenceSiteName): Promise<void> {
  const siteSwitcher = page.getByRole("button", { name: new RegExp(siteName, "i") }).first()
  await expect(siteSwitcher).toBeVisible({ timeout: 60_000 })
  await siteSwitcher.click()
  await page.getByRole("menuitem", { name: new RegExp(siteName, "i") }).click()
}
