import { expect, test } from "@playwright/test"
import path from "path"
import { fileURLToPath } from "url"

import { getArtisanAssignedCellPath } from "../lib/assignment-fixtures"
import { loginAs } from "../lib/auth-fixtures"
import {
  expectUploadedPhotoCount,
  openNewInspectionSheet,
  uploadInspectionPhasePhotoAndWaitForPresign,
} from "../lib/inspection-fixtures"
import { waitForSyncReady } from "../lib/site-fixtures"

const e2eRoot = path.dirname(fileURLToPath(import.meta.url))
const fixtureImagePath = path.resolve(
  e2eRoot,
  "../../apps/web/public/logo-email.png"
)

test.describe("Artisan inspection submit", () => {
  test("artisan submits inspection with photo when score is 2 or lower", async ({
    page,
  }) => {
    test.setTimeout(180_000)

    await loginAs(page, "ARTISAN")
    await waitForSyncReady(page)

    const cellPath = await getArtisanAssignedCellPath(page.request)
    await page.goto(cellPath)
    await waitForSyncReady(page)

    await openNewInspectionSheet(page)

    // Every component needs a score before submit; mark non-evidence rows as not inspected.
    const notInspectedButtons = page.getByRole("button", { name: "5 Not Inspected" })
    const componentCount = await notInspectedButtons.count()
    for (let componentIndex = 0; componentIndex < componentCount; componentIndex++) {
      await notInspectedButtons.nth(componentIndex).click()
    }

    const draftUploadResponse = page.waitForResponse(
      (response) =>
        response.url().includes("/api/powersync/upload") &&
        response.request().method() === "POST" &&
        response.ok(),
      { timeout: 90_000 }
    )
    await page.getByRole("button", { name: "2 Long-term Replacement" }).first().click()
    await draftUploadResponse.catch(() => undefined)

    await page.getByPlaceholder("Damage Notes").fill("E2E damage notes for score 2")
    await expect(page.locator('input[type="file"][accept="image/*"]')).toHaveCount(2)

    await uploadInspectionPhasePhotoAndWaitForPresign(page, "before", fixtureImagePath)
    await expectUploadedPhotoCount(page, 1)

    await uploadInspectionPhasePhotoAndWaitForPresign(page, "after", fixtureImagePath)
    await expectUploadedPhotoCount(page, 2)

    await expect(page.getByRole("button", { name: "Submit" })).toBeEnabled({ timeout: 60_000 })

    await page.getByRole("button", { name: "Submit" }).click()
    await expect(page.getByText("Inspection submitted")).toBeVisible({ timeout: 30_000 })
  })
})
