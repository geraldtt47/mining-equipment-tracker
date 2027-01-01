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
    organizationAiSetting: {
      findUnique: async () => null,
      create: async (args: { data: Record<string, unknown> }) => ({
        id: "ai-setting-1",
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
        ...args.data,
      }),
    },
    ...overrides,
  } as never
}

// getAuth() is a process-wide singleton; parallel tests race on getSession mocks.
describe.serial("AI settings", () => {
  afterEach(() => {
    resetPrismaForTests()
    const auth = getAuth()
    const getSession = auth.api.getSession as { mockRestore?: () => void }
    getSession.mockRestore?.()
  })

  test("artisan cannot read AI settings", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("ARTISAN") as never
    )
    setPrismaForTests(createPrismaMock())

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status } = await requestJson(app, "/api/ai/settings")

    expect(status).toBe(403)
  })

  test("manager can read AI settings", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("MANAGER") as never
    )
    setPrismaForTests(createPrismaMock())

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status, body } = await requestJson(app, "/api/ai/settings")

    expect(status).toBe(200)
    const settings = body?.settings as {
      aiEnabled?: boolean
      analysisModel?: string
      embeddingModel?: string
      vectorizationStatus?: string
      vectorizationDone?: number
      vectorizationTotal?: number | null
      lastVectorizedAt?: string | null
      scheduledAt?: string | null
    }
    expect(settings.aiEnabled).toBe(true)
    expect(settings.analysisModel).toBe("gpt-5-nano")
    expect(settings.embeddingModel).toBe("text-embedding-3-small")
    expect(settings.vectorizationStatus).toBe("IDLE")
    expect(settings.vectorizationDone).toBe(0)
    expect(settings.vectorizationTotal).toBeNull()
    expect(settings.lastVectorizedAt).toBeNull()
    expect(settings.scheduledAt).toBeNull()
    expect(body?.allowedAnalysisModels).toContain("gpt-5-nano")
  })
})
