import { describe, expect, test } from "vitest"

import { runWithInspectionSyncLock } from "./inspection-sync-lock"

describe("runWithInspectionSyncLock", () => {
  test("serializes operations for the same inspection", async () => {
    const callOrder: string[] = []

    const first = runWithInspectionSyncLock("insp-1", async () => {
      await new Promise((resolve) => {
        window.setTimeout(resolve, 20)
      })
      callOrder.push("first")
    })

    const second = runWithInspectionSyncLock("insp-1", async () => {
      callOrder.push("second")
    })

    await Promise.all([first, second])

    expect(callOrder).toEqual(["first", "second"])
  })

  test("does not block operations for different inspections", async () => {
    const callOrder: string[] = []

    await Promise.all([
      runWithInspectionSyncLock("insp-1", async () => {
        callOrder.push("insp-1")
      }),
      runWithInspectionSyncLock("insp-2", async () => {
        callOrder.push("insp-2")
      }),
    ])

    expect(callOrder.sort()).toEqual(["insp-1", "insp-2"])
  })
})
