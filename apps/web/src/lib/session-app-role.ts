import { authClient } from "./auth-client.ts"
import { parseAppRole } from "@repo/domain-users/services"
import type { AppRole } from "@repo/shared/schemas/roles"

type SessionUser = {
  appRole?: unknown
  canCreateSites?: unknown
}

export function getSessionAppRole(
  user: SessionUser | null | undefined
): AppRole | null {
  return parseAppRole(user?.appRole)
}

export function getSessionCanCreateSites(
  user: SessionUser | null | undefined
): boolean {
  return user?.canCreateSites === true
}

export function useSessionAppRole(): AppRole | null {
  const { data: session } = authClient.useSession()
  return getSessionAppRole(session?.user)
}
