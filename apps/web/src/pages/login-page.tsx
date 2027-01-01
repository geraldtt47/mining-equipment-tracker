import { Navigate, useSearchParams } from "react-router-dom"

import { Spinner } from "@repo/ui/components/spinner"
import { AuthPageShell } from "@/components/auth-page-shell.tsx"
import { LoginForm } from "@/components/login-form.tsx"
import { authClient } from "@/lib/auth-client.ts"
import { getRoleHomePathForUser } from "@repo/domain-users/services"

function getSafeRedirectPath(value: string | null): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return null
  }

  return value
}

export function LoginPage() {
  const [searchParams] = useSearchParams()
  const { data: session, isPending } = authClient.useSession()

  if (isPending) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <Spinner className="size-8" />
      </div>
    )
  }

  if (session) {
    const redirectPath = getSafeRedirectPath(searchParams.get("redirect"))
    const homePath = getRoleHomePathForUser(session.user)
    return (
      <Navigate
        to={redirectPath ?? (homePath === "/" ? "/admin/overview" : homePath)}
        replace
      />
    )
  }

  return (
    <AuthPageShell>
      <LoginForm />
    </AuthPageShell>
  )
}
