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
      findMany: async () => [],
    },
    site: {
      findMany: async () => [],
    },
    ...overrides,
  } as never
}

describe("sites RBAC", () => {
  afterEach(() => {
    resetPrismaForTests()
    const auth = getAuth()
    const getSession = auth.api.getSession as { mockRestore?: () => void }
    getSession.mockRestore?.()
  })

  test("artisan cannot create a site", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("ARTISAN") as never
    )
    setPrismaForTests(createPrismaMock())

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status, body } = await requestJson(app, "/api/sites", {
      method: "POST",
      body: { name: "Plant" },
    })

    expect(status).toBe(403)
    expect(body?.error).toBe("Forbidden")
  })

  test("manager without canCreateSites cannot create a site", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("MANAGER", { canCreateSites: false }) as never
    )
    setPrismaForTests(createPrismaMock())

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status } = await requestJson(app, "/api/sites", {
      method: "POST",
      body: { name: "Plant" },
    })

    expect(status).toBe(403)
  })

  test("artisan GET /api/sites is scoped to assignments", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("ARTISAN", { userId: "artisan-1" }) as never
    )

    const assignedSiteIds: string[] = []
    setPrismaForTests(
      createPrismaMock({
        userSiteAssignment: {
          findMany: async () => [{ siteId: "site-assigned" }],
        },
        site: {
          findMany: async (args: { where?: { id?: { in?: string[] } } }) => {
            assignedSiteIds.push(...(args.where?.id?.in ?? []))
            return []
          },
        },
      })
    )

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status, body } = await requestJson(app, "/api/sites")

    expect(status).toBe(200)
    expect(body).toEqual({ sites: [] })
    expect(assignedSiteIds).toEqual(["site-assigned"])
  })

  test("manager GET /api/sites is scoped to assignments", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("MANAGER", { userId: "manager-1" }) as never
    )

    const assignedSiteIds: string[] = []
    setPrismaForTests(
      createPrismaMock({
        userSiteAssignment: {
          findMany: async () => [{ siteId: "site-mgr" }],
        },
        site: {
          findMany: async (args: { where?: { id?: { in?: string[] } } }) => {
            assignedSiteIds.push(...(args.where?.id?.in ?? []))
            return []
          },
        },
      })
    )

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status } = await requestJson(app, "/api/sites")

    expect(status).toBe(200)
    expect(assignedSiteIds).toEqual(["site-mgr"])
  })

  test("artisan cannot access sites registry", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("ARTISAN") as never
    )
    setPrismaForTests(createPrismaMock())

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status } = await requestJson(app, "/api/sites/registry")

    expect(status).toBe(403)
  })
})
