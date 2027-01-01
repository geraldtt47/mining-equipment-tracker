import { expect, test } from "@playwright/test"

test("API health returns ok via Vite proxy", async ({ request }) => {
  const response = await request.get("/api/health")
  expect(response.ok()).toBeTruthy()

  const body = await response.json()
  expect(body).toEqual({ status: "ok", service: "conmon-api" })
})
