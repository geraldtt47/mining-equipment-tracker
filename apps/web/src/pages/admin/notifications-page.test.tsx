import { describe, expect, test, vi, afterEach } from "vitest"
import { cleanup, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { AdminNotificationsPage } from "./notifications-page.tsx"
import { renderWithProviders } from "../../../test/render-with-providers.tsx"

const mutateAsync = vi.fn()

vi.mock("@repo/domain-hierarchy/api", () => ({
  useSitesQuery: () => ({
    data: [{ id: "site-1", name: "Plant A", slug: "plant-a" }],
    isPending: false,
  }),
}))

vi.mock("@repo/domain-users/api", () => ({
  useNotificationSettingsQuery: () => ({
    data: {
      id: "ns-1",
      siteId: "site-1",
      criticalInspection: true,
      breakdownSubmitted: true,
      everyInspection: false,
    },
    isPending: false,
  }),
  useUpdateNotificationSettingsMutation: () => ({
    mutateAsync,
    isPending: false,
  }),
}))

afterEach(() => {
  cleanup()
  mutateAsync.mockReset()
})

describe("AdminNotificationsPage", () => {
  test("toggles a notification rule", async () => {
    const user = userEvent.setup()
    renderWithProviders(<AdminNotificationsPage />)

    const everySwitch = screen.getByLabelText("Every Inspection Submitted")
    await user.click(everySwitch)

    expect(mutateAsync).toHaveBeenCalledWith({ everyInspection: true })
  })
})
