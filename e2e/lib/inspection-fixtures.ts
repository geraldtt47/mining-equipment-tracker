import { expect, type Page } from "@playwright/test"

export type InspectionPhotoPhaseLabel = "before" | "after"

export async function waitForCellInspectionPrerequisites(page: Page): Promise<void> {
  await expect(page.getByRole("button", { name: "+ New Inspection" })).toBeVisible({
    timeout: 60_000,
  })

  await page
    .waitForResponse(
      (response) => response.url().includes("/components") && response.ok(),
      { timeout: 60_000 }
    )
    .catch(() => undefined)
}

export async function openNewInspectionSheet(page: Page): Promise<void> {
  await waitForCellInspectionPrerequisites(page)
  await page.getByRole("button", { name: "+ New Inspection" }).click()

  await expect(page.getByRole("heading", { name: "Inspection Sheet" })).toBeVisible({
    timeout: 30_000,
  })
  await expect(page.getByRole("button", { name: "5 Not Inspected" }).first()).toBeVisible({
    timeout: 30_000,
  })
}

function getPhaseFileInput(page: Page, phase: InspectionPhotoPhaseLabel) {
  const phaseIndex = phase === "before" ? 0 : 1
  return page.locator('input[type="file"][accept="image/*"]').nth(phaseIndex)
}

export async function uploadInspectionPhasePhoto(
  page: Page,
  phase: InspectionPhotoPhaseLabel,
  filePath: string
): Promise<void> {
  const fileInput = getPhaseFileInput(page, phase)
  await expect(fileInput).toBeAttached({ timeout: 15_000 })
  await fileInput.setInputFiles(filePath)

  // Confirm the sheet reacted to the file selection (AttachmentTrigger uses input.click()).
  await expect(
    page.locator('[data-slot="attachment"][data-state="uploading"]').first()
  ).toBeVisible({ timeout: 15_000 })
}

export async function uploadInspectionPhasePhotoAndWaitForPresign(
  page: Page,
  phase: InspectionPhotoPhaseLabel,
  filePath: string
): Promise<void> {
  const presignResponse = page.waitForResponse(
    (response) =>
      response.url().includes("/api/media/presign") &&
      response.request().method() === "POST" &&
      response.ok(),
    { timeout: 120_000 }
  )

  await uploadInspectionPhasePhoto(page, phase, filePath)
  await presignResponse
}

export async function expectUploadedPhotoCount(
  page: Page,
  expectedCount: number,
  timeout = 120_000
): Promise<void> {
  const uploadedAttachments = page.locator('[data-slot="attachment"][data-state="done"]')
  const errorAttachments = page.locator('[data-slot="attachment"][data-state="error"]')

  await expect
    .poll(
      async () => {
        const errorCount = await errorAttachments.count()
        if (errorCount > 0) {
          const errorText = await errorAttachments.first().innerText()
          throw new Error(`Photo upload failed in UI: ${errorText}`)
        }

        return uploadedAttachments.count()
      },
      {
        message: `Expected ${expectedCount} uploaded photo attachment(s)`,
        timeout,
      }
    )
    .toBe(expectedCount)
}
