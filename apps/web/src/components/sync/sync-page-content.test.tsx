import { describe, expect, test, vi } from "vitest"
import { screen } from "@testing-library/react"

import { SyncPageContent } from "@/components/sync/sync-page-content.tsx"
import { renderWithProviders } from "../../../test/render-with-providers.tsx"

vi.mock("@/lib/auth-client.ts", () => ({
  authClient: {
    useSession: () => ({
      data: {
        user: { id: "user-admin", appRole: "ADMIN" },
      },
    }),
  },
}))

vi.mock("@/lib/powersync/powersync-context", () => ({
  usePowerSyncDb: () => null,
  usePowerSyncInitError: () => null,
}))

vi.mock("@/hooks/use-sync-status.ts", () => ({
  useSyncStatus: () => ({
    isOnline: true,
    pendingCount: 0,
    pendingRows: [],
    connected: true,
    uploading: false,
    downloading: false,
    lastSyncedAt: null,
    uploadError: undefined,
    downloadError: undefined,
    connectionState: "synced",
    statusLabel: "Online & Synced",
    badgeVariant: "outline",
    endpoint: "http://localhost:8080",
    isReady: true,
  }),
  useSyncStatusFallback: () => ({
    isOnline: true,
    pendingCount: 0,
    pendingPhotoCount: 0,
    pendingRows: [],
    connected: false,
    uploading: false,
    downloading: false,
    lastSyncedAt: null,
    uploadError: undefined,
    downloadError: undefined,
    connectionState: "syncing",
    statusLabel: "Connecting…",
    statusDotState: "unavailable",
    badgeVariant: "secondary",
    endpoint: "http://localhost:8080",
    isReady: false,
  }),
}))

describe("SyncPageContent", () => {
  test("shows admin diagnostics panel and upload queue filters", () => {
    renderWithProviders(<SyncPageContent showTitle={false} />)

    expect(screen.getByText("Sync Diagnostics (Admin)")).toBeVisible()
    expect(screen.getByLabelText("Search upload queue")).toBeVisible()
    expect(screen.getByLabelText("Filter by operation")).toBeVisible()
    expect(screen.getByLabelText("Filter by change type")).toBeVisible()
    expect(screen.getByRole("heading", { name: "Upload Queue" })).toBeVisible()
  })
})
