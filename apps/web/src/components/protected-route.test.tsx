import { afterEach, describe, expect, test, vi } from "vitest"
import { cleanup, screen } from "@testing-library/react"
import { Route, Routes, useSearchParams } from "react-router-dom"

import { ProtectedRoute } from "./protected-route.tsx"
import { renderWithProviders } from "../../test/render-with-providers.tsx"

const sessionState = vi.hoisted(() => ({
  data: null as { user: { email: string } } | null,
  isPending: false,
}))

vi.mock("@/lib/auth-client.ts", () => ({
  authClient: {
    useSession: () => ({
      data: sessionState.data,
      isPending: sessionState.isPending,
    }),
  },
}))

afterEach(() => {
  cleanup()
  sessionState.data = null
  sessionState.isPending = false
})

describe("ProtectedRoute", () => {
  test("redirects unauthenticated users to /login with return path", () => {
    sessionState.data = null

    function LoginPage() {
      const [searchParams] = useSearchParams()
      return <p>Login page {searchParams.get("redirect")}</p>
    }

    renderWithProviders(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/artisan/history/preview"
          element={
            <ProtectedRoute>
              <p>Preview content</p>
            </ProtectedRoute>
          }
        />
      </Routes>,
      { initialEntries: ["/artisan/history/preview"] }
    )

    expect(screen.getByText("Login page /artisan/history/preview")).toBeInTheDocument()
    expect(screen.queryByText("Preview content")).not.toBeInTheDocument()
  })
})
