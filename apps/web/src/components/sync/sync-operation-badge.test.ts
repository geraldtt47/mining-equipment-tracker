import { describe, expect, test } from "vitest"

import {
  formatSyncOperationLabel,
  syncOperationBadgeClass,
} from "./sync-operation-badge"

describe("sync operation badge", () => {
  test("returns uppercase operation codes", () => {
    expect(formatSyncOperationLabel("PUT")).toBe("PUT")
    expect(formatSyncOperationLabel("patch")).toBe("PATCH")
    expect(formatSyncOperationLabel("DELETE")).toBe("DELETE")
    expect(formatSyncOperationLabel("PHOTO")).toBe("PHOTO")
  })

  test("assigns distinct badge classes per operation", () => {
    expect(syncOperationBadgeClass("PUT")).toContain("emerald")
    expect(syncOperationBadgeClass("PATCH")).toContain("sky")
    expect(syncOperationBadgeClass("DELETE")).toContain("destructive")
    expect(syncOperationBadgeClass("PHOTO")).toContain("violet")
  })
})
