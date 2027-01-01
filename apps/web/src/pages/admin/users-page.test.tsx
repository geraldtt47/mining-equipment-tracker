import { describe, expect, test, vi, afterEach } from "vitest"
import { cleanup, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { AdminUsersPage } from "./users-page.tsx"
import { renderWithProviders } from "../../../test/render-with-providers.tsx"

const mockUsers = [
  {
    id: "user-admin",
    name: "ConMon Admin",
    email: "admin@example.com",
    appRole: "ADMIN",
    canCreateSites: false,
    archivedAt: null,
    accessRevoked: false,
  },
  {
    id: "user-manager",
    name: "Site Manager",
    email: "manager@example.com",
    appRole: "MANAGER",
    canCreateSites: true,
    archivedAt: null,
    accessRevoked: false,
  },
  {
    id: "user-artisan",
    name: "Bongani Khumalo",
    email: "bongani@example.com",
    appRole: "ARTISAN",
    canCreateSites: false,
    archivedAt: null,
    accessRevoked: false,
  },
]

vi.mock("@/lib/auth-client.ts", () => ({
  authClient: {
    useSession: () => ({
      data: {
        user: { id: "user-admin", appRole: "ADMIN", canCreateSites: false },
      },
    }),
    organization: {
      inviteMember: vi.fn(),
    },
  },
}))

vi.mock("@repo/domain-users/api", () => ({
  useUsersQuery: () => ({
    isPending: false,
    data: mockUsers,
  }),
  usePatchUserMutation: () => ({
    mutateAsync: vi.fn(),
    isPending: false,
  }),
  useAssignUserAvatarMutation: () => ({
    mutateAsync: vi.fn(),
    isPending: false,
  }),
  useArchiveUserMutation: () => ({
    mutateAsync: vi.fn(),
    isPending: false,
  }),
  useRestoreUserMutation: () => ({
    mutateAsync: vi.fn(),
    isPending: false,
  }),
  useRevokeUserAccessMutation: () => ({
    mutateAsync: vi.fn(),
    isPending: false,
  }),
  useRestoreUserAccessMutation: () => ({
    mutateAsync: vi.fn(),
    isPending: false,
  }),
}))

afterEach(() => {
  cleanup()
})

describe("AdminUsersPage", () => {
  test("renders users table and filter toolbar", () => {
    renderWithProviders(<AdminUsersPage />)

    expect(
      screen.getByRole("heading", { name: "Users & Access" })
    ).toBeVisible()
    expect(screen.getByLabelText("Search users")).toBeVisible()
    expect(screen.getByLabelText("Filter by role")).toBeVisible()
    expect(screen.getByLabelText("Filter by status")).toBeVisible()
    expect(screen.getByLabelText("Filter by can create sites")).toBeVisible()
    expect(screen.getByText("ConMon Admin")).toBeVisible()
    expect(screen.getByText("Bongani Khumalo")).toBeVisible()
    expect(screen.getByRole("columnheader", { name: "Actions" })).toBeVisible()
  })

  test("filters users by search term", async () => {
    const user = userEvent.setup()
    renderWithProviders(<AdminUsersPage />)

    await user.type(screen.getByLabelText("Search users"), "bongani")

    expect(screen.getByText("Bongani Khumalo")).toBeVisible()
    expect(screen.queryByText("ConMon Admin")).not.toBeInTheDocument()
    expect(screen.queryByText("Site Manager")).not.toBeInTheDocument()
  })

  test("shows empty state when no users match filters", async () => {
    const user = userEvent.setup()
    renderWithProviders(<AdminUsersPage />)

    await user.type(screen.getByLabelText("Search users"), "missing-user")

    expect(
      screen.getByText("No users match the current filters.")
    ).toBeVisible()
    expect(screen.queryByRole("table")).not.toBeInTheDocument()
  })

  test("renders view action for a user row", () => {
    renderWithProviders(<AdminUsersPage />)

    expect(screen.getByLabelText("View Bongani Khumalo")).toBeVisible()
  })
})
