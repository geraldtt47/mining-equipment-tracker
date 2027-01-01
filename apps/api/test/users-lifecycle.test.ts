import { afterEach, describe, expect, spyOn, test } from "bun:test"
import { getAuth } from "@repo/auth"

import { resetPrismaForTests, setPrismaForTests } from "../src/lib/db"
import { createSessionResult, getTestEnv, requestJson } from "./request-utils"

const targetUser = {
  id: "artisan-1",
  name: "Artisan One",
  email: "artisan@test.com",
  appRole: "ARTISAN",
  canCreateSites: false,
  image: null,
  archivedAt: null,
  banned: false,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
}

function createPrismaMock(overrides: Record<string, unknown> = {}) {
  return {
    member: {
      findFirst: async () => ({
        organizationId: "org-1",
        user: targetUser,
      }),
      findMany: async () => [{ organizationId: "org-1", user: targetUser }],
    },
    userSiteAssignment: {
      findMany: async (args?: {
        where?: { userId?: string; siteId?: { in?: string[] }; user?: { appRole?: string } }
      }) => {
        if (args?.where?.user?.appRole === "MANAGER") {
          return [
            {
              siteId: "site-1",
              user: {
                id: "manager-1",
                name: "Site Manager",
                email: "manager@test.com",
              },
              site: { id: "site-1", name: "North Plant" },
            },
          ]
        }

        return [
          {
            id: "assignment-1",
            scopeKey: "artisan-1|site-1||",
            userId: "artisan-1",
            siteId: "site-1",
            sectionId: null,
            cellId: null,
            createdAt: new Date("2026-01-01T00:00:00.000Z"),
            updatedAt: new Date("2026-01-01T00:00:00.000Z"),
            site: { id: "site-1", name: "North Plant" },
          },
        ]
      },
      findFirst: async () => ({ id: "assignment-1" }),
    },
    user: {
      update: async (args: { data: Record<string, unknown> }) => ({
        ...targetUser,
        ...args.data,
      }),
    },
    session: {
      deleteMany: async () => ({ count: 1 }),
    },
    inspection: {
      count: async () => 2,
      findMany: async () => [],
    },
    breakdownReport: {
      count: async () => 1,
      findMany: async () => [],
    },
    auditLog: {
      create: async () => ({}),
    },
    ...overrides,
  } as never
}

describe("users lifecycle routes", () => {
  afterEach(() => {
    resetPrismaForTests()
    const auth = getAuth()
    const getSession = auth.api.getSession as { mockRestore?: () => void }
    getSession.mockRestore?.()
  })

  test("manager cannot archive themselves", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("MANAGER", { userId: "manager-1" }) as never
    )
    setPrismaForTests(
      createPrismaMock({
        member: {
          findFirst: async () => ({
            organizationId: "org-1",
            user: { ...targetUser, id: "manager-1", appRole: "MANAGER" },
          }),
        },
      })
    )

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status, body } = await requestJson(app, "/api/users/manager-1/archive", {
      method: "POST",
    })

    expect(status).toBe(403)
    expect(body?.message).toBe("You cannot perform this action on your own account")
  })

  test("admin can archive an artisan", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("ADMIN", { userId: "admin-1" }) as never
    )
    setPrismaForTests(createPrismaMock())

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status, body } = await requestJson(app, "/api/users/artisan-1/archive", {
      method: "POST",
    })

    expect(status).toBe(200)
    expect(body?.user).toBeDefined()
  })

  test("restore access is blocked for archived users", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("ADMIN", { userId: "admin-1" }) as never
    )
    setPrismaForTests(
      createPrismaMock({
        member: {
          findFirst: async () => ({
            organizationId: "org-1",
            user: {
              ...targetUser,
              archivedAt: new Date("2026-02-01T00:00:00.000Z"),
              banned: true,
            },
          }),
        },
      })
    )

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status, body } = await requestJson(
      app,
      "/api/users/artisan-1/restore-access",
      { method: "POST" }
    )

    expect(status).toBe(400)
    expect(body?.message).toBe(
      "Restore the archived user instead of restoring access separately"
    )
  })

  test("GET /api/users/:userId returns profile for admin", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("ADMIN", { userId: "admin-1" }) as never
    )
    setPrismaForTests(createPrismaMock())

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status, body } = await requestJson(app, "/api/users/artisan-1")

    expect(status).toBe(200)
    expect(body?.profile).toBeDefined()
  })
})
