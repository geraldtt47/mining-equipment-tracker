import { describe, expect, test } from "vitest"

import {
  deriveSyncStatusDotState,
  syncStatusDotClass,
} from "./sync-status-dot"

describe("sync status dot", () => {
  test("maps connection snapshots to visual states", () => {
    expect(
      deriveSyncStatusDotState({
        isOnline: true,
        connectionState: "synced",
        isReady: true,
      })
    ).toBe("synced")

    expect(
      deriveSyncStatusDotState({
        isOnline: true,
        connectionState: "syncing",
        isReady: true,
      })
    ).toBe("syncing")

    expect(
      deriveSyncStatusDotState({
        isOnline: false,
        connectionState: "offline",
        isReady: true,
      })
    ).toBe("offline")

    expect(
      deriveSyncStatusDotState({
        isOnline: true,
        connectionState: "offline",
        isReady: true,
      })
    ).toBe("unavailable")

    expect(
      deriveSyncStatusDotState({
        isOnline: true,
        connectionState: "syncing",
        isReady: false,
      })
    ).toBe("unavailable")

    expect(
      deriveSyncStatusDotState({
        isOnline: true,
        connectionState: "synced",
        isReady: true,
        uploadError: new Error("upload failed"),
      })
    ).toBe("error")
  })

  test("assigns distinct dot classes per state", () => {
    expect(syncStatusDotClass("synced")).toContain("emerald")
    expect(syncStatusDotClass("syncing")).toContain("amber")
    expect(syncStatusDotClass("unavailable")).toContain("destructive")
    expect(syncStatusDotClass("offline")).toContain("muted-foreground")
    expect(syncStatusDotClass("error")).toContain("destructive")
  })
})
