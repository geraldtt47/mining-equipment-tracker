import { Navigate } from "react-router-dom"
import { Spinner } from "@repo/ui/components/spinner"

import { authClient } from "@/lib/auth-client.ts"
import { getRoleHomePathForUser } from "@repo/domain-users/services"

export function RoleHomeRedirect() {
  const { data: session, isPending } = authClient.useSession()

  if (isPending) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <Spinner className="size-8" />
      </div>
    )
  }

  if (!session) {
    return <Navigate to="/login" replace />
  }

  const homePath = getRoleHomePathForUser(session.user)

  if (homePath === "/") {
    return <Navigate to="/admin/overview" replace />
  }

  return <Navigate to={homePath} replace />
}
