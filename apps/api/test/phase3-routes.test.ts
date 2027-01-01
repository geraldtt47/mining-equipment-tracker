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

describe("powersync upload", () => {
  afterEach(() => {
    resetPrismaForTests()
    const auth = getAuth()
    const getSession = auth.api.getSession as { mockRestore?: () => void }
    getSession.mockRestore?.()
  })

  test("applies a draft inspection put in a transaction", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("ARTISAN", { userId: "artisan-1" }) as never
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
    const { status, body } = await requestJson(app, "/api/powersync/upload", {
      method: "POST",
      body: {
        crud: [
          {
            op: "PUT",
            type: "inspections",
            id: "insp-1",
            opData: {
              cell_id: "cell-1",
              status: "DRAFT",
              inspection_date: "2026-08-19T10:00:00.000Z",
            },
          },
        ],
      },
    })

    expect(status).toBe(200)
    expect(body?.applied).toBe(1)
    expect(created).toHaveLength(1)
  })

  test("managers cannot upload inspections", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("MANAGER") as never
    )
    setPrismaForTests(createPrismaMock())

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status, body } = await requestJson(app, "/api/powersync/upload", {
      method: "POST",
      body: {
        crud: [
          {
            op: "PUT",
            type: "inspections",
            id: "insp-1",
            opData: { cell_id: "cell-1", status: "DRAFT" },
          },
        ],
      },
    })

    expect(status).toBe(400)
    expect(body?.applied).toBe(0)
  })

  test("accepts draft photo rows with empty storage_key", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("ARTISAN", { userId: "artisan-1" }) as never
    )
    const upserted: unknown[] = []
    setPrismaForTests(
      createPrismaMock({
        inspection: {
          findUnique: async () => ({
            id: "insp-1",
            artisanId: "artisan-1",
            status: "DRAFT",
            cell: { section: { siteId: "site-1" } },
          }),
        },
        inspectionPhoto: {
          findUnique: async () => null,
          upsert: async (args: { create: unknown }) => {
            upserted.push(args.create)
            return args.create
          },
        },
      })
    )

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status, body } = await requestJson(app, "/api/powersync/upload", {
      method: "POST",
      body: {
        crud: [
          {
            op: "PUT",
            type: "inspection_photos",
            id: "photo-1",
            opData: {
              inspection_id: "insp-1",
              component_id: "comp-1",
              storage_key: "",
            },
          },
        ],
      },
    })

    expect(status).toBe(200)
    expect(body?.applied).toBe(1)
    expect(upserted).toHaveLength(1)
  })
})

describe("media presign", () => {
  afterEach(() => {
    resetPrismaForTests()
    const auth = getAuth()
    const getSession = auth.api.getSession as { mockRestore?: () => void }
    getSession.mockRestore?.()
  })

  test("rejects unsupported content types", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("ARTISAN") as never
    )
    setPrismaForTests(createPrismaMock())

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status, body } = await requestJson(app, "/api/media/presign", {
      method: "POST",
      body: {
        filename: "a.png",
        contentType: "image/png",
        purpose: "inspection",
      },
    })

    expect(status).toBe(400)
    expect(body?.error).toBe("ValidationError")
  })

  test("forbids presign when inspection is not owned", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("ARTISAN", { userId: "artisan-1" }) as never
    )
    setPrismaForTests(
      createPrismaMock({
        inspection: {
          findUnique: async () => ({
            id: "insp-1",
            artisanId: "other-user",
            status: "DRAFT",
            cell: { section: { siteId: "site-1" } },
          }),
        },
      })
    )

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status, body } = await requestJson(app, "/api/media/presign", {
      method: "POST",
      body: {
        filename: "a.webp",
        contentType: "image/webp",
        purpose: "inspection",
        inspectionId: "insp-1",
        componentId: "comp-1",
      },
    })

    expect(status).toBe(403)
    expect(body?.message).toBe("Inspection not owned")
  })
})

describe("breakdown reports", () => {
  afterEach(() => {
    resetPrismaForTests()
    const auth = getAuth()
    const getSession = auth.api.getSession as { mockRestore?: () => void }
    getSession.mockRestore?.()
  })

  test("artisan can create a breakdown report", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("ARTISAN", { userId: "artisan-1" }) as never
    )
    setPrismaForTests(createPrismaMock())

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status, body } = await requestJson(app, "/api/breakdown-reports", {
      method: "POST",
      body: {
        cellId: "cell-1",
        breakdownType: "Mechanical",
        description: "Rotor seizure",
        startedAt: "2026-08-19T08:00:00.000Z",
        endedAt: "2026-08-19T10:00:00.000Z",
        fitterName: "John Smith",
        spareAvailability: "On site",
      },
    })

    expect(status).toBe(201)
    expect((body?.report as { breakdownType?: string } | undefined)?.breakdownType).toBe(
      "Mechanical"
    )
  })
})
