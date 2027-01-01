import { afterEach, describe, expect, test } from "bun:test"

import { resetPrismaForTests, setPrismaForTests } from "../src/lib/db"
import { buildManagerAuditLogWhere } from "../src/lib/manager-scope"

function createPrismaMock() {
  return {
    userSiteAssignment: {
      findMany: async () => [{ siteId: "site-1" }],
    },
    section: {
      findMany: async () => [{ id: "section-1" }],
    },
    flotationCell: {
      findMany: async () => [{ id: "cell-1" }],
    },
    inspection: {
      findMany: async () => [{ id: "inspection-1" }],
    },
    breakdownReport: {
      findMany: async () => [{ id: "breakdown-1" }],
    },
  } as never
}

describe("manager-scope", () => {
  afterEach(() => {
    resetPrismaForTests()
  })

  test("buildManagerAuditLogWhere excludes platform actions", async () => {
    setPrismaForTests(createPrismaMock())

    const where = await buildManagerAuditLogWhere("manager-1", "org-1")

    expect(where.action).toEqual({
      notIn: ["AI_SETTINGS_CHANGED", "NOTIFICATION_SETTINGS_CHANGED"],
    })
    expect(where.organizationId).toBe("org-1")
    expect(where.OR).toBeDefined()
  })
})
