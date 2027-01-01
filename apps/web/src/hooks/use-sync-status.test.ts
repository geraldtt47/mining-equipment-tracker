import { describe, expect, test } from "vitest"

import {
  deriveConnectionState,
  deriveStatusLabel,
} from "./use-sync-status.ts"

describe("deriveConnectionState", () => {
  test("returns offline when browser is offline", () => {
    expect(
      deriveConnectionState({
        isOnline: false,
        connected: true,
        connecting: false,
        pendingCount: 0,
        pendingPhotoCount: 0,
        sdkUploading: false,
        reconnectGraceActive: false,
      })
    ).toBe("offline")
  })

  test("returns syncing while connecting or in reconnect grace", () => {
    expect(
      deriveConnectionState({
        isOnline: true,
        connected: false,
        connecting: true,
        pendingCount: 0,
        pendingPhotoCount: 0,
        sdkUploading: false,
        reconnectGraceActive: false,
      })
    ).toBe("syncing")

    expect(
      deriveConnectionState({
        isOnline: true,
        connected: false,
        connecting: false,
        pendingCount: 0,
        pendingPhotoCount: 0,
        sdkUploading: false,
        reconnectGraceActive: true,
      })
    ).toBe("syncing")
  })

  test("returns offline when online but disconnected outside grace", () => {
    expect(
      deriveConnectionState({
        isOnline: true,
        connected: false,
        connecting: false,
        pendingCount: 0,
        pendingPhotoCount: 0,
        sdkUploading: false,
        reconnectGraceActive: false,
      })
    ).toBe("offline")
  })

  test("returns syncing when connected with pending uploads", () => {
    expect(
      deriveConnectionState({
        isOnline: true,
        connected: true,
        connecting: false,
        pendingCount: 2,
        pendingPhotoCount: 0,
        sdkUploading: false,
        reconnectGraceActive: false,
      })
    ).toBe("syncing")
  })

  test("returns synced when connected with no pending work", () => {
    expect(
      deriveConnectionState({
        isOnline: true,
        connected: true,
        connecting: false,
        pendingCount: 0,
        pendingPhotoCount: 0,
        sdkUploading: false,
        reconnectGraceActive: false,
      })
    ).toBe("synced")
  })
})

describe("deriveStatusLabel", () => {
  test("uses Title Case for sync unavailable states", () => {
    expect(
      deriveStatusLabel({
        connectionState: "offline",
        isOnline: true,
        connected: false,
        connecting: false,
        reconnectGraceActive: false,
        hasSynced: false,
        pendingCount: 0,
        pendingPhotoCount: 0,
      })
    ).toBe("Sync Unavailable")

    expect(
      deriveStatusLabel({
        connectionState: "offline",
        isOnline: true,
        connected: false,
        connecting: false,
        reconnectGraceActive: false,
        hasSynced: false,
        pendingCount: 2,
        pendingPhotoCount: 1,
      })
    ).toBe("Sync Unavailable (3 Queued)")
  })

  test("shows connecting while handshake is in progress", () => {
    expect(
      deriveStatusLabel({
        connectionState: "syncing",
        isOnline: true,
        connected: false,
        connecting: true,
        reconnectGraceActive: false,
        hasSynced: false,
        pendingCount: 0,
        pendingPhotoCount: 0,
      })
    ).toBe("Connecting…")
  })

  test("shows sync pending before first download completes", () => {
    expect(
      deriveStatusLabel({
        connectionState: "syncing",
        isOnline: true,
        connected: true,
        connecting: false,
        reconnectGraceActive: false,
        hasSynced: false,
        pendingCount: 0,
        pendingPhotoCount: 0,
      })
    ).toBe("Sync Pending")
  })

  test("shows online and synced only after initial sync", () => {
    expect(
      deriveStatusLabel({
        connectionState: "synced",
        isOnline: true,
        connected: true,
        connecting: false,
        reconnectGraceActive: false,
        hasSynced: true,
        pendingCount: 0,
        pendingPhotoCount: 0,
      })
    ).toBe("Online & Synced")
  })
})
