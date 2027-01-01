import { Navigate, useLocation } from "react-router-dom"
import { Spinner } from "@repo/ui/components/spinner"
import { authClient } from "@/lib/auth-client.ts"

type ProtectedRouteProps = {
  children: React.ReactNode
}

function buildLoginRedirectPath(pathname: string, search: string): string {
  const targetPath = `${pathname}${search}`
  return `/login?redirect=${encodeURIComponent(targetPath)}`
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { data: session, isPending } = authClient.useSession()
  const location = useLocation()

  if (isPending) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <Spinner className="size-8" />
      </div>
    )
  }

  if (!session) {
    return (
      <Navigate
        replace
        to={buildLoginRedirectPath(location.pathname, location.search)}
      />
    )
  }

  return children
}
