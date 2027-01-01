import { afterEach, describe, expect, spyOn, test } from "bun:test"
import { getAuth } from "@repo/auth"

import { resetPrismaForTests, setPrismaForTests } from "../src/lib/db"
import { createSessionResult, getTestEnv, requestJson } from "./request-utils"

const now = new Date("2026-08-01T00:00:00.000Z")

function createPrismaMock(overrides: Record<string, unknown> = {}) {
  return {
    member: {
      findFirst: async () => ({ organizationId: "org-1" }),
    },
    site: {
      findFirst: async () => ({ id: "site-1", organizationId: "org-1" }),
    },
    siteNotificationSetting: {
      findUnique: async () => ({
        id: "ns-1",
        siteId: "site-1",
        criticalInspection: true,
        breakdownSubmitted: true,
        everyInspection: false,
        createdAt: now,
        updatedAt: now,
      }),
      create: async (args: { data: Record<string, unknown> }) => ({
        id: "ns-1",
        createdAt: now,
        updatedAt: now,
        ...args.data,
      }),
      update: async (args: { data: Record<string, unknown> }) => ({
        id: "ns-1",
        siteId: "site-1",
        criticalInspection: true,
        breakdownSubmitted: true,
        everyInspection: false,
        createdAt: now,
        updatedAt: now,
        ...args.data,
      }),
    },
    ...overrides,
  } as never
}

describe("notification settings", () => {
  afterEach(() => {
    resetPrismaForTests()
    const auth = getAuth()
    const getSession = auth.api.getSession as { mockRestore?: () => void }
    getSession.mockRestore?.()
  })

  test("artisan cannot read notification settings", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("ARTISAN") as never
    )
    setPrismaForTests(createPrismaMock())

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status } = await requestJson(app, "/api/sites/site-1/notification-settings")

    expect(status).toBe(403)
  })

  test("manager can get and update notification settings", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("MANAGER") as never
    )
    setPrismaForTests(createPrismaMock())

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const getResult = await requestJson(app, "/api/sites/site-1/notification-settings")
    expect(getResult.status).toBe(200)

    const putResult = await requestJson(app, "/api/sites/site-1/notification-settings", {
      method: "PUT",
      body: { everyInspection: true },
    })

    expect(putResult.status).toBe(200)
    const settings = putResult.body?.settings as { everyInspection?: boolean }
    expect(settings.everyInspection).toBe(true)
  })
})
