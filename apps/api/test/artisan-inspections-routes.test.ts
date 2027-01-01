import { afterEach, describe, expect, spyOn, test, vi } from "bun:test"
import { getAuth } from "@repo/auth"

import { resetPrismaForTests, setPrismaForTests } from "../src/lib/db"
import { createSessionResult, getTestEnv, requestJson } from "./request-utils"

function createPrismaMock(overrides: Record<string, unknown> = {}) {
  return {
    member: {
      findFirst: async () => ({ organizationId: "org-1" }),
    },
    inspection: {
      findMany: async () => [
        {
          id: "insp-1",
          cellId: "cell-1",
          artisanId: "artisan-1",
          inspectionDate: new Date("2026-08-22T12:00:00.000Z"),
          status: "SUBMITTED",
          createdAt: new Date("2026-08-22T12:00:00.000Z"),
          updatedAt: new Date("2026-08-22T12:00:00.000Z"),
        },
      ],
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
    ...overrides,
  } as never
}

describe("artisan inspections", () => {
  afterEach(() => {
    resetPrismaForTests()
    const auth = getAuth()
    const getSession = auth.api.getSession as { mockRestore?: () => void }
    getSession.mockRestore?.()
  })

  test("artisan can list own inspections", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("ARTISAN", { userId: "artisan-1" }) as never
    )
    setPrismaForTests(createPrismaMock())

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status, body } = await requestJson(app, "/api/inspections/mine")

    expect(status).toBe(200)
    const payload = body as {
      inspections: Array<{ artisan_id: string }>
      items: unknown[]
    }
    expect(payload.inspections).toHaveLength(1)
    expect(payload.items).toHaveLength(1)
    expect(payload.inspections[0]?.artisan_id).toBe("artisan-1")
  })

  test("artisan can check draft inspection readiness", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("ARTISAN", { userId: "artisan-1" }) as never
    )
    setPrismaForTests(
      createPrismaMock({
        inspection: {
          findFirst: async () => ({ id: "insp-draft-1" }),
        },
      })
    )

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status, body } = await requestJson(
      app,
      "/api/inspections/drafts/insp-draft-1/ready"
    )

    expect(status).toBe(200)
    expect(body).toEqual({ ready: true })
  })

  test("returns ready false when draft inspection is not on server", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("ARTISAN", { userId: "artisan-1" }) as never
    )
    setPrismaForTests(
      createPrismaMock({
        inspection: {
          findFirst: async () => null,
        },
      })
    )

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status, body } = await requestJson(
      app,
      "/api/inspections/drafts/missing/ready"
    )

    expect(status).toBe(200)
    expect(body).toEqual({ ready: false })
  })

  test("artisan can discard own draft inspection", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("ARTISAN", { userId: "artisan-1" }) as never
    )
    const deleteMock = vi.fn(async () => ({ id: "insp-draft-1" }))
    setPrismaForTests(
      createPrismaMock({
        inspection: {
          findFirst: async () => ({ id: "insp-draft-1" }),
          delete: deleteMock,
        },
      })
    )

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status } = await requestJson(
      app,
      "/api/inspections/drafts/insp-draft-1",
      { method: "DELETE" }
    )

    expect(status).toBe(204)
    expect(deleteMock).toHaveBeenCalled()
  })
})
