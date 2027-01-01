import { afterEach, describe, expect, spyOn, test } from "bun:test"
import { getAuth } from "@repo/auth"

import { resetPrismaForTests, setPrismaForTests } from "../src/lib/db"
import { createSessionResult, getTestEnv, requestJson } from "./request-utils"

function createPrismaMock(overrides: Record<string, unknown> = {}) {
  return {
    member: {
      findFirst: async () => ({ organizationId: "org-1" }),
    },
    userSiteAssignment: {
      findFirst: async () => ({ id: "asg-1" }),
    },
    site: {
      findFirst: async () => ({ id: "site-1", organizationId: "org-1" }),
    },
    inspection: {
      findFirst: async () => ({
        id: "insp-1",
        cellId: "cell-1",
        artisanId: "artisan-1",
        inspectionDate: new Date("2026-08-22T12:00:00.000Z"),
        status: "SUBMITTED",
        createdAt: new Date("2026-08-22T12:00:00.000Z"),
        updatedAt: new Date("2026-08-22T12:00:00.000Z"),
      }),
    },
    inspectionItem: {
      findMany: async () => [
        {
          id: "item-1",
          inspectionId: "insp-1",
          componentId: "comp-1",
          score: 2,
          damageNotes: "Wear visible",
        },
      ],
    },
    inspectionPhoto: {
      findMany: async () => [
        {
          id: "photo-1",
          inspectionId: "insp-1",
          componentId: "comp-1",
          storageKey: "inspections/org/insp/comp/photo.webp",
          thumbnailKey: null,
        },
      ],
    },
    ...overrides,
  } as never
}

describe("inspection detail", () => {
  afterEach(() => {
    resetPrismaForTests()
    const auth = getAuth()
    const getSession = auth.api.getSession as { mockRestore?: () => void }
    getSession.mockRestore?.()
  })

  test("manager can load submitted inspection detail", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("MANAGER", { userId: "manager-1" }) as never
    )
    setPrismaForTests(createPrismaMock())

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status, body } = await requestJson(app, "/api/sites/site-1/inspections/insp-1")

    expect(status).toBe(200)
    expect(body?.inspection).toBeTruthy()
    expect((body?.items as unknown[]).length).toBe(1)
    expect((body?.photos as unknown[]).length).toBe(1)
  })

  test("artisan cannot view another artisan inspection", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("ARTISAN", { userId: "artisan-2" }) as never
    )
    setPrismaForTests(createPrismaMock())

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status } = await requestJson(app, "/api/sites/site-1/inspections/insp-1")

    expect(status).toBe(403)
  })

  test("artisan can view own submitted inspection", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("ARTISAN", { userId: "artisan-1" }) as never
    )
    setPrismaForTests(createPrismaMock())

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status, body } = await requestJson(app, "/api/sites/site-1/inspections/insp-1")

    expect(status).toBe(200)
    expect((body?.inspection as { artisan_id?: string })?.artisan_id).toBe("artisan-1")
  })
})
