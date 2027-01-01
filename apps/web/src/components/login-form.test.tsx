import { describe, expect, test, vi, afterEach } from "vitest"
import userEvent from "@testing-library/user-event"
import { cleanup, screen } from "@testing-library/react"

import { LoginForm } from "./login-form.tsx"
import { renderWithProviders } from "../../test/render-with-providers.tsx"

const mockNavigate = vi.fn()

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom")
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  }
})

vi.mock("@/lib/toast.ts", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock("@/lib/auth-client.ts", () => ({
  authClient: {
    signIn: {
      email: vi.fn(),
    },
    useSession: () => ({ data: null }),
  },
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe("LoginForm", () => {
  test("shows validation error when submitting empty form", async () => {
    const user = userEvent.setup()

    renderWithProviders(<LoginForm />)

    await user.click(screen.getByRole("button", { name: "Login" }))

    expect(await screen.findByText("Password is required")).toBeInTheDocument()
  })

  test("toggles password visibility", async () => {
    const user = userEvent.setup()

    renderWithProviders(<LoginForm />)

    const passwordInput = screen.getByLabelText("Password")
    expect(passwordInput).toHaveAttribute("type", "password")

    await user.click(screen.getByRole("button", { name: "Show Password" }))

    expect(passwordInput).toHaveAttribute("type", "text")
    expect(screen.getByRole("button", { name: "Hide Password" })).toBeInTheDocument()
  })

  test("redirects manager to manager dashboard after sign-in", async () => {
    const user = userEvent.setup()
    const { authClient } = await import("@/lib/auth-client.ts")

    vi.mocked(authClient.signIn.email).mockResolvedValue({
      data: {
        user: {
          id: "manager-1",
          email: "manager@manager.com",
          name: "Manager",
          appRole: "MANAGER",
        },
      },
      error: null,
    })

    renderWithProviders(<LoginForm />)

    await user.type(screen.getByLabelText("Email"), "manager@manager.com")
    await user.type(screen.getByLabelText("Password"), "password123")
    await user.click(screen.getByRole("button", { name: "Login" }))

    expect(mockNavigate).toHaveBeenCalledWith("/manager/dashboard", {
      replace: true,
    })

    const { toast } = await import("@/lib/toast.ts")
    expect(toast.success).toHaveBeenCalledWith("Signed in.")
  })

  test("shows auth error alert when sign-in fails", async () => {
    const user = userEvent.setup()
    const { authClient } = await import("@/lib/auth-client.ts")

    vi.mocked(authClient.signIn.email).mockResolvedValue({
      data: null,
      error: {
        message: "Invalid email or password",
      },
    })

    renderWithProviders(<LoginForm />)

    await user.type(screen.getByLabelText("Email"), "admin@admin.com")
    await user.type(screen.getByLabelText("Password"), "wrong-password")
    await user.click(screen.getByRole("button", { name: "Login" }))

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Invalid email or password"
    )
    expect(mockNavigate).not.toHaveBeenCalled()
  })
})
