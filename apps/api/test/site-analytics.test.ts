import { afterEach, describe, expect, spyOn, test } from "bun:test"
import { getAuth } from "@repo/auth"

import { resetPrismaForTests, setPrismaForTests } from "../src/lib/db"
import { createSessionResult, getTestEnv, requestJson } from "./request-utils"

describe("GET /api/sites/:siteId/analytics", () => {
  afterEach(() => {
    resetPrismaForTests()
    const auth = getAuth()
    const getSession = auth.api.getSession as { mockRestore?: () => void }
    getSession.mockRestore?.()
  })

  test("returns submitted inspections for assigned manager", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("MANAGER", { userId: "manager-1" }) as never
    )

    setPrismaForTests({
      member: {
        findFirst: async () => ({ organizationId: "org-1" }),
      },
      site: {
        findFirst: async () => ({ id: "site-1" }),
      },
      flotationCell: {
        findMany: async () => [{ id: "cell-1" }],
      },
      inspection: {
        findMany: async () => [
          {
            id: "inspection-1",
            cellId: "cell-1",
            artisanId: "artisan-1",
            inspectionDate: new Date("2026-08-18T12:00:00.000Z"),
            status: "SUBMITTED",
            createdAt: new Date("2026-08-18T12:00:00.000Z"),
            updatedAt: new Date("2026-08-18T12:00:00.000Z"),
          },
        ],
      },
      inspectionItem: {
        findMany: async () => [
          {
            id: "item-1",
            inspectionId: "inspection-1",
            componentId: "component-1",
            score: 2,
            damageNotes: "Score 2 defect",
          },
        ],
      },
      inspectionPhoto: {
        findMany: async () => [],
      },
      userSiteAssignment: {
        findFirst: async () => ({ id: "assignment-1" }),
      },
    } as never)

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status, body } = await requestJson(app, "/api/sites/site-1/analytics")

    expect(status).toBe(200)
    const analytics = body as {
      inspections?: unknown[]
      items?: Array<{ score?: number }>
    }
    expect(analytics.inspections).toHaveLength(1)
    expect(analytics.items?.[0]?.score).toBe(2)
  })

  test("returns empty payload when site has cells but no submitted inspections", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("ADMIN", { userId: "admin-1" }) as never
    )

    setPrismaForTests({
      member: {
        findFirst: async () => ({ organizationId: "org-1" }),
      },
      site: {
        findFirst: async () => ({ id: "site-1" }),
      },
      flotationCell: {
        findMany: async () => [{ id: "cell-1" }],
      },
      inspection: {
        findMany: async () => [],
      },
      userSiteAssignment: {
        findFirst: async () => ({ id: "assignment-1" }),
      },
    } as never)

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status, body } = await requestJson(app, "/api/sites/site-1/analytics")

    expect(status).toBe(200)
    expect(body?.inspections).toEqual([])
    expect(body?.items).toEqual([])
    expect(body?.photos).toEqual([])
  })

  test("forbids manager without site assignment", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("MANAGER", { userId: "manager-1" }) as never
    )

    setPrismaForTests({
      member: {
        findFirst: async () => ({ organizationId: "org-1" }),
      },
      site: {
        findFirst: async () => ({ id: "site-1" }),
      },
      userSiteAssignment: {
        findFirst: async () => null,
      },
    } as never)

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status } = await requestJson(app, "/api/sites/site-1/analytics")

    expect(status).toBe(403)
  })
})
