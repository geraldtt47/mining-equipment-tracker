import type { AppRole } from "@repo/shared/schemas/roles"

export function canCreateSite(
  appRole: AppRole | null,
  canCreateSites: boolean
): boolean {
  if (appRole === "ADMIN") {
    return true
  }

  return appRole === "MANAGER" && canCreateSites
}

export function canMutateHierarchy(appRole: AppRole | null): boolean {
  return appRole === "ADMIN" || appRole === "MANAGER"
}

export function canDeleteSite(appRole: AppRole | null): boolean {
  return appRole === "ADMIN"
}

export function canListAllAssignments(appRole: AppRole | null): boolean {
  return appRole === "ADMIN" || appRole === "MANAGER"
}

export function canManageAssignments(appRole: AppRole | null): boolean {
  return appRole === "ADMIN" || appRole === "MANAGER"
}

export function canCaptureInspection(appRole: AppRole | null): boolean {
  return appRole === "ADMIN" || appRole === "ARTISAN"
}

export function canViewSubmittedInspections(appRole: AppRole | null): boolean {
  return appRole === "ADMIN" || appRole === "MANAGER" || appRole === "ARTISAN"
}

export function canFileBreakdown(appRole: AppRole | null): boolean {
  return appRole === "ADMIN" || appRole === "MANAGER" || appRole === "ARTISAN"
}

export function canPatchUser(input: {
  actorRole: AppRole | null
  targetRole: AppRole
  nextRole?: AppRole
  settingCanCreateSites: boolean
}): { allowed: boolean; message?: string } {
  const { actorRole, targetRole, nextRole, settingCanCreateSites } = input

  if (actorRole === "ADMIN") {
    return { allowed: true }
  }

  if (actorRole !== "MANAGER") {
    return { allowed: false, message: "Insufficient role" }
  }

  if (settingCanCreateSites) {
    return { allowed: false, message: "Only Admin can set canCreateSites" }
  }

  if (targetRole !== "ARTISAN") {
    return { allowed: false, message: "Managers can only edit artisan users" }
  }

  if (nextRole && nextRole === "ADMIN") {
    return { allowed: false, message: "Managers cannot assign Admin" }
  }

  return { allowed: true }
}

const ROLE_RANK: Record<AppRole, number> = {
  ARTISAN: 0,
  MANAGER: 1,
  ADMIN: 2,
}

export function canViewUser(input: {
  actorRole: AppRole | null
  actorId: string
  targetId: string
  targetRole: AppRole
  hasOverlap: boolean
}): { allowed: boolean; message?: string } {
  const { actorRole, actorId, targetId, targetRole, hasOverlap } = input

  if (actorRole !== "ADMIN" && actorRole !== "MANAGER") {
    return { allowed: false, message: "Insufficient role" }
  }

  if (actorId === targetId) {
    return { allowed: true }
  }

  if (actorRole === "ADMIN") {
    return { allowed: true }
  }

  if (targetRole === "ADMIN") {
    return { allowed: false, message: "Managers cannot view admin users" }
  }

  if (!hasOverlap) {
    return { allowed: false, message: "User is outside your site scope" }
  }

  return { allowed: true }
}

export function canManageUserLifecycle(input: {
  actorRole: AppRole | null
  actorId: string
  targetId: string
  targetRole: AppRole
  hasOverlap: boolean
}): { allowed: boolean; message?: string } {
  const { actorRole, actorId, targetId, targetRole, hasOverlap } = input

  if (actorId === targetId) {
    return {
      allowed: false,
      message: "You cannot perform this action on your own account",
    }
  }

  if (actorRole === "ADMIN") {
    return { allowed: true }
  }

  if (actorRole !== "MANAGER") {
    return { allowed: false, message: "Insufficient role" }
  }

  if (targetRole !== "ARTISAN") {
    return { allowed: false, message: "Managers can only manage artisan users" }
  }

  if (!hasOverlap) {
    return { allowed: false, message: "User is outside your site scope" }
  }

  return { allowed: true }
}

export function isPrivilegeEscalation(input: {
  currentRole: AppRole
  nextRole: AppRole
  currentCanCreateSites?: boolean
  nextCanCreateSites?: boolean
}): boolean {
  if (ROLE_RANK[input.nextRole] > ROLE_RANK[input.currentRole]) {
    return true
  }

  if (input.nextCanCreateSites && !input.currentCanCreateSites) {
    return true
  }

  return false
}
