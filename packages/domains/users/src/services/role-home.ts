import { appRoleSchema, type AppRole } from "@repo/shared/schemas/roles"

const roleHomePaths: Record<AppRole, string> = {
  ADMIN: "/admin/overview",
  MANAGER: "/manager/dashboard",
  ARTISAN: "/artisan/assignments",
}

export function parseAppRole(value: unknown): AppRole | null {
  const parsed = appRoleSchema.safeParse(value)
  return parsed.success ? parsed.data : null
}

export function getRoleHomePath(appRole: AppRole | null | undefined): string {
  if (!appRole) {
    return "/"
  }

  return roleHomePaths[appRole]
}

export function getRoleHomePathForUser(
  user: { appRole?: unknown } | null | undefined
): string {
  return getRoleHomePath(parseAppRole(user?.appRole))
}
