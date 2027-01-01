import { afterEach, describe, expect, spyOn, test } from "bun:test"
import { getAuth } from "@repo/auth"

import { resetPrismaForTests, setPrismaForTests } from "../src/lib/db"
import { createSessionResult, getTestEnv, requestJson } from "./request-utils"

const now = new Date("2026-08-01T00:00:00.000Z")

function createPrismaMock(overrides: Record<string, unknown> = {}) {
  const organization = {
    id: "org-1",
    name: "ConMon",
    slug: "conmon",
    metadata: JSON.stringify({ timezone: "Africa/Johannesburg" }),
    createdAt: now,
    updatedAt: now,
  }

  return {
    member: {
      count: async () => 3,
      findFirst: async () => ({ organizationId: "org-1" }),
    },
    organization: {
      findUniqueOrThrow: async () => organization,
      update: async (args: { data: Record<string, unknown> }) => ({
        ...organization,
        ...args.data,
        updatedAt: now,
      }),
    },
    site: {
      count: async (args?: { where?: { archivedAt?: null } }) =>
        args?.where?.archivedAt === null ? 2 : 2,
    },
    invitation: {
      count: async () => 1,
    },
    organizationAiSetting: {
      findUnique: async () => ({
        id: "ai-1",
        organizationId: "org-1",
        aiEnabled: true,
        analysisModel: "gpt-5-nano",
        embeddingModel: "text-embedding-3-small",
        vectorizationStatus: "IDLE",
        vectorizationDone: 0,
        vectorizationTotal: null,
        lastVectorizedAt: null,
        scheduledAt: null,
        createdAt: now,
        updatedAt: now,
      }),
      create: async (args: { data: Record<string, unknown> }) => ({
        id: "ai-1",
        createdAt: now,
        updatedAt: now,
        ...args.data,
      }),
    },
    ...overrides,
  } as never
}

describe("system settings", () => {
  afterEach(() => {
    resetPrismaForTests()
    const auth = getAuth()
    const getSession = auth.api.getSession as { mockRestore?: () => void }
    getSession.mockRestore?.()
  })

  test("manager cannot read system settings", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("MANAGER") as never
    )
    setPrismaForTests(createPrismaMock())

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status } = await requestJson(app, "/api/settings/system")

    expect(status).toBe(403)
  })

  test("admin can read and update system settings", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("ADMIN") as never
    )
    setPrismaForTests(createPrismaMock())

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const getResult = await requestJson(app, "/api/settings/system")

    expect(getResult.status).toBe(200)
    const settings = getResult.body as {
      organization?: { name?: string; timezone?: string }
      exports?: { exportLogoStorageKey?: string | null }
      counts?: { members?: number }
      features?: { aiEnabled?: boolean }
    }
    expect(settings.organization?.name).toBe("ConMon")
    expect(settings.organization?.timezone).toBe("Africa/Johannesburg")
    expect(settings.exports?.exportLogoStorageKey).toBeNull()
    expect(settings.counts?.members).toBe(3)
    expect(settings.features?.aiEnabled).toBe(true)

    const putResult = await requestJson(app, "/api/settings/system", {
      method: "PUT",
      body: { name: "ConMon Mining" },
    })

    expect(putResult.status).toBe(200)
    const organization = putResult.body?.organization as { name?: string }
    expect(organization.name).toBe("ConMon Mining")
  })

  test("org members can read inspection evidence settings", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("ARTISAN") as never
    )
    setPrismaForTests(createPrismaMock())

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status, body } = await requestJson(app, "/api/settings/inspection-evidence")

    expect(status).toBe(200)
    expect(body).toEqual({
      requireBeforePhoto: true,
      requireAfterPhoto: true,
    })
  })

  test("admin can update inspection evidence toggles", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("ADMIN") as never
    )
    setPrismaForTests(createPrismaMock())

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const putResult = await requestJson(app, "/api/settings/system", {
      method: "PUT",
      body: { requireBeforePhoto: false },
    })

    expect(putResult.status).toBe(200)
  })

  test("org members can read export settings", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("ARTISAN") as never
    )
    setPrismaForTests(createPrismaMock())

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status, body } = await requestJson(app, "/api/settings/exports")

    expect(status).toBe(200)
    expect(body).toEqual({ exportLogoStorageKey: null })
  })

  test("admin can request export logo presign", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("ADMIN") as never
    )
    setPrismaForTests(createPrismaMock())

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status, body } = await requestJson(app, "/api/settings/export-logo/presign", {
      method: "POST",
      body: { contentType: "image/png" },
    })

    expect(status).toBe(200)
    const presign = body as { uploadUrl?: string; storageKey?: string }
    expect(presign.uploadUrl).toContain("http")
    expect(presign.storageKey).toBe("exports/org-1/logo.png")
  })
})
