import { describe, expect, test, vi } from "vitest"
import { screen } from "@testing-library/react"

import { ArtisanSyncPage } from "./sync-page.tsx"
import { renderWithProviders } from "../../../test/render-with-providers.tsx"

vi.mock("@/components/sync/sync-page-content.tsx", () => ({
  SyncPageContent: () => <div data-testid="sync-page-content">Offline Sync content</div>,
}))

describe("ArtisanSyncPage", () => {
  test("renders sync page content", () => {
    renderWithProviders(<ArtisanSyncPage />)

    expect(screen.getByTestId("sync-page-content")).toBeVisible()
  })
})
