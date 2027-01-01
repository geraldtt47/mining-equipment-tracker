import { expect, test } from "@playwright/test"

import { loginAs } from "../lib/auth-fixtures"
import { isLiveOpenAiConfigured } from "../lib/is-live-openai-configured"

test.describe("AI query smoke", () => {
  test("manager can open AI analysis when enabled", async ({ page }) => {
    test.setTimeout(90_000)

    await loginAs(page, "MANAGER")
    await page.goto("/manager/ai")

    await expect(page.getByRole("heading", { name: "AI Analysis" })).toBeVisible({
      timeout: 30_000,
    })
    await expect(
      page.getByPlaceholder(/Ask about inspection trends/i)
    ).toBeVisible()
    await expect(page.getByText("Activate AI in settings")).not.toBeVisible()
  })

  test.describe("with OpenAI configured", () => {
    test.skip(
      !isLiveOpenAiConfigured(),
      "OPENAI_API_KEY not set — optional journey #5 skipped in CI"
    )

    test("manager submits a query and receives a response", async ({ page }) => {
      test.setTimeout(120_000)

      await loginAs(page, "MANAGER")
      await page.goto("/manager/ai")

      await expect(page.getByRole("heading", { name: "AI Analysis" })).toBeVisible({
        timeout: 30_000,
      })

      const query = "How many inspections were submitted?"
      const queryInput = page.getByPlaceholder(/Ask about inspection trends/i)
      await queryInput.fill(query)

      const responsePromise = page.waitForResponse(
        (response) =>
          response.url().includes("/api/ai/query") && response.request().method() === "POST",
        { timeout: 90_000 }
      )

      await page.getByRole("button", { name: "Send message" }).click()

      const apiResponse = await responsePromise
      expect(apiResponse.status()).toBe(200)

      const body = (await apiResponse.json()) as { answer?: string }
      expect(body.answer?.trim().length).toBeGreaterThan(0)

      await expect(page.getByText(query)).toBeVisible()
      await expect(page.getByText(body.answer!.slice(0, 40), { exact: false })).toBeVisible({
        timeout: 10_000,
      })
    })
  })
})
