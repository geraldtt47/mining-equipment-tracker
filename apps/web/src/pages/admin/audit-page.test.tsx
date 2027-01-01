import { describe, expect, test, vi, afterEach } from "vitest"
import { cleanup, screen } from "@testing-library/react"

import { AdminAuditPage } from "./audit-page.tsx"
import { renderWithProviders } from "../../../test/render-with-providers.tsx"

vi.mock("@repo/domain-users/api", () => ({
  useAuditLogsQuery: () => ({
    data: [
      {
        id: "audit-1",
        actorId: "user-admin",
        actorName: "ConMon Admin",
        action: "SITE_CREATED",
        resourceType: "site",
        resourceId: "site-1",
        resourceLabel: "Valterra Platinum",
        details: "Created flotation plant hierarchy with 3 sections.",
        ipAddress: "10.42.0.12",
        createdAt: "2026-08-07T08:30:00.000Z",
      },
      {
        id: "audit-2",
        actorId: "user-artisan",
        actorName: "Bongani Khumalo",
        action: "INSPECTION_SUBMITTED",
        resourceType: "inspection",
        resourceId: "inspection-1",
        resourceLabel: "Cell No. 438FT02-3",
        details: "Submitted shift inspection with 2 critical component scores.",
        ipAddress: "192.168.14.55",
        createdAt: "2026-08-18T14:00:00.000Z",
      },
    ],
    isPending: false,
    isError: false,
  }),
}))

afterEach(() => {
  cleanup()
})

describe("AdminAuditPage", () => {
  test("renders audit history table and seeded event details", () => {
    renderWithProviders(<AdminAuditPage />)

    expect(screen.getByRole("heading", { name: "Audit Logs" })).toBeVisible()
    expect(screen.getByText("Valterra Platinum")).toBeVisible()
    expect(screen.getByText("Site Created")).toBeVisible()
    expect(
      screen.getByText(
        "Submitted shift inspection with 2 critical component scores."
      )
    ).toBeVisible()
  })
})
