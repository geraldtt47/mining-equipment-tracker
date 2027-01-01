import type { ReactNode } from "react"
import { Navigate } from "react-router-dom"

import { Spinner } from "@repo/ui/components/spinner"

import { authClient } from "@/lib/auth-client.ts"
import { getSessionAppRole } from "@/lib/session-app-role.ts"
import { getRoleHomePath } from "@repo/domain-users/services"
import type { AppRole } from "@repo/shared/schemas/roles"

type RoleGuardProps = {
  allowedRoles: AppRole[]
  children: ReactNode
}

export function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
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

  const appRole = getSessionAppRole(session.user)

  if (!appRole || !allowedRoles.includes(appRole)) {
    return <Navigate to={getRoleHomePath(appRole)} replace />
  }

  return children
}
