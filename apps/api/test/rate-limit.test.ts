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
      findFirst: async () => ({ id: "asg-1" }),
    },
    site: {
      findFirst: async () => ({ id: "site-1", organizationId: "org-1" }),
    },
    flotationCell: {
      findUnique: async () => ({
        id: "cell-1",
        sectionId: "section-1",
        section: { siteId: "site-1" },
      }),
    },
    inspection: {
      findUnique: async () => null,
      findFirst: async () => null,
      create: async (args: { data: Record<string, unknown> }) => args.data,
      update: async (args: { data: Record<string, unknown> }) => args.data,
      delete: async () => ({}),
    },
    inspectionItem: {
      findUnique: async () => null,
      findMany: async () => [],
      upsert: async () => ({}),
      delete: async () => ({}),
    },
    inspectionPhoto: {
      findUnique: async () => null,
      findMany: async () => [],
      upsert: async () => ({}),
      delete: async () => ({}),
    },
    componentTemplate: {
      findMany: async () => [{ id: "comp-1" }],
    },
    breakdownReport: {
      create: async (args: { data: Record<string, unknown> }) => ({
        ...args.data,
        id: "bd-1",
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
        photoKeys: args.data.photoKeys ?? [],
        componentId: args.data.componentId ?? null,
      }),
      findUnique: async () => null,
    },
    $transaction: async (callback: (tx: unknown) => Promise<unknown>) => {
      const client = createPrismaMock(overrides)
      return callback(client)
    },
    ...overrides,
  } as never
}

const powersyncUploadBody = {
  crud: [
    {
      op: "PUT",
      type: "inspections",
      id: "insp-rate-limit-1",
      opData: {
        cell_id: "cell-1",
        status: "DRAFT",
        inspection_date: "2026-08-19T10:00:00.000Z",
      },
    },
  ],
}

describe("rate limiting", () => {
  const originalRateLimitDisabled = process.env.RATE_LIMIT_DISABLED
  const originalPowersyncMax = process.env.RATE_LIMIT_POWERSYNC_UPLOAD_MAX
  const originalPowersyncWindow = process.env.RATE_LIMIT_POWERSYNC_UPLOAD_WINDOW_MS

  afterEach(() => {
    resetPrismaForTests()
    const auth = getAuth()
    const getSession = auth.api.getSession as { mockRestore?: () => void }
    getSession.mockRestore?.()

    if (originalRateLimitDisabled === undefined) {
      delete process.env.RATE_LIMIT_DISABLED
    } else {
      process.env.RATE_LIMIT_DISABLED = originalRateLimitDisabled
    }

    if (originalPowersyncMax === undefined) {
      delete process.env.RATE_LIMIT_POWERSYNC_UPLOAD_MAX
    } else {
      process.env.RATE_LIMIT_POWERSYNC_UPLOAD_MAX = originalPowersyncMax
    }

    if (originalPowersyncWindow === undefined) {
      delete process.env.RATE_LIMIT_POWERSYNC_UPLOAD_WINDOW_MS
    } else {
      process.env.RATE_LIMIT_POWERSYNC_UPLOAD_WINDOW_MS = originalPowersyncWindow
    }
  })

  test("returns 429 after exceeding PowerSync upload limit", async () => {
    getTestEnv()
    process.env.RATE_LIMIT_DISABLED = "false"
    process.env.RATE_LIMIT_POWERSYNC_UPLOAD_MAX = "2"
    process.env.RATE_LIMIT_POWERSYNC_UPLOAD_WINDOW_MS = "60000"

    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("ARTISAN", { userId: "artisan-rate-limit" }) as never
    )
    const created: unknown[] = []
    setPrismaForTests(
      createPrismaMock({
        inspection: {
          findUnique: async () => null,
          findFirst: async () => null,
          create: async (args: { data: unknown }) => {
            created.push(args.data)
            return args.data
          },
        },
      })
    )

    const { createApp } = await import("../src/app.ts")
    const app = createApp()

    const first = await requestJson(app, "/api/powersync/upload", {
      method: "POST",
      body: powersyncUploadBody,
    })
    const second = await requestJson(app, "/api/powersync/upload", {
      method: "POST",
      body: powersyncUploadBody,
    })
    const third = await requestJson(app, "/api/powersync/upload", {
      method: "POST",
      body: powersyncUploadBody,
    })

    expect(first.status).toBe(200)
    expect(second.status).toBe(200)
    expect(third.status).toBe(429)
    expect(third.body?.error).toBe("TooManyRequests")
  })

  test("can be disabled with RATE_LIMIT_DISABLED=true", async () => {
    getTestEnv()
    process.env.RATE_LIMIT_DISABLED = "true"
    process.env.RATE_LIMIT_POWERSYNC_UPLOAD_MAX = "1"
    process.env.RATE_LIMIT_POWERSYNC_UPLOAD_WINDOW_MS = "60000"

    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("ARTISAN", { userId: "artisan-rate-limit-disabled" }) as never
    )
    setPrismaForTests(
      createPrismaMock({
        inspection: {
          findUnique: async () => null,
          findFirst: async () => null,
          create: async (args: { data: unknown }) => args.data,
        },
      })
    )

    const { createApp } = await import("../src/app.ts")
    const app = createApp()

    const first = await requestJson(app, "/api/powersync/upload", {
      method: "POST",
      body: powersyncUploadBody,
    })
    const second = await requestJson(app, "/api/powersync/upload", {
      method: "POST",
      body: powersyncUploadBody,
    })

    expect(first.status).toBe(200)
    expect(second.status).toBe(200)
  })
})
