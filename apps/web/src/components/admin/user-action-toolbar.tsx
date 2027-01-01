import { Link } from "react-router-dom"
import { Archive, Eye, RotateCcw, ShieldCheck, ShieldOff } from "lucide-react"

import { Button } from "@repo/ui/components/button"
import { cn } from "@repo/ui/lib/utils"
import { LinkButton } from "@/components/link-button.tsx"
import type { UserActionTarget } from "@/hooks/use-user-action-dialogs.ts"
import type { OrgUserDto } from "@repo/domain-users/schemas"
import { canManageUserLifecycle } from "@repo/domain-users/services"
import type { AppRole } from "@repo/shared/schemas/roles"

type UserActionToolbarProps = {
  user: OrgUserDto
  actorRole: AppRole | null
  actorId: string
  showView?: boolean
  variant?: "icon" | "labeled"
  onArchive: (target: UserActionTarget) => void
  onRestore: (target: UserActionTarget) => void
  onRevokeAccess: (target: UserActionTarget) => void
  onRestoreAccess: (target: UserActionTarget) => void
}

function toActionTarget(user: OrgUserDto): UserActionTarget {
  return {
    id: user.id,
    name: user.name,
    archivedAt: user.archivedAt,
    accessRevoked: user.accessRevoked,
  }
}

export function UserActionToolbar({
  user,
  actorRole,
  actorId,
  showView = true,
  variant = "icon",
  onArchive,
  onRestore,
  onRevokeAccess,
  onRestoreAccess,
}: UserActionToolbarProps) {
  const target = toActionTarget(user)
  const isArchived = user.archivedAt !== null
  const isAccessRevoked = user.accessRevoked
  const isSelf = actorId === user.id

  const canManage =
    !isSelf &&
    canManageUserLifecycle({
      actorRole,
      actorId,
      targetId: user.id,
      targetRole: user.appRole,
      // Managers outside overlap are blocked server-side; show actions for artisan targets.
      hasOverlap: actorRole === "ADMIN" || user.appRole === "ARTISAN",
    }).allowed

  const isLabeled = variant === "labeled"
  const buttonSize = isLabeled ? "sm" : "icon"
  const buttonVariant = isLabeled ? "outline" : "ghost"

  return (
    <div
      className={cn(
        "flex gap-2",
        isLabeled
          ? "w-full flex-wrap sm:w-auto sm:justify-end"
          : "justify-end gap-1"
      )}
    >
      {showView ? (
        isLabeled ? (
          <LinkButton
            size="sm"
            to={`/admin/users/${user.id}`}
            variant="outline"
          >
            <Eye className="size-4" />
            View profile
          </LinkButton>
        ) : (
          <Button
            aria-label={`View ${user.name}`}
            className="min-h-11 min-w-11"
            size={buttonSize}
            variant={buttonVariant}
            asChild
          >
            <Link to={`/admin/users/${user.id}`}>
              <Eye className="size-4" />
            </Link>
          </Button>
        )
      ) : null}

      {canManage && isArchived ? (
        <Button
          aria-label={isLabeled ? undefined : `Restore ${user.name}`}
          className={isLabeled ? undefined : "min-h-11 min-w-11"}
          size={buttonSize}
          variant={buttonVariant}
          onClick={() => {
            onRestore(target)
          }}
        >
          <RotateCcw className="size-4" />
          {isLabeled ? "Restore" : null}
        </Button>
      ) : null}

      {canManage && !isArchived ? (
        <Button
          aria-label={isLabeled ? undefined : `Archive ${user.name}`}
          className={isLabeled ? undefined : "min-h-11 min-w-11"}
          size={buttonSize}
          variant={buttonVariant}
          onClick={() => {
            onArchive(target)
          }}
        >
          <Archive className="size-4" />
          {isLabeled ? "Archive" : null}
        </Button>
      ) : null}

      {canManage && !isArchived && !isAccessRevoked ? (
        <Button
          aria-label={isLabeled ? undefined : `Revoke access for ${user.name}`}
          className={cn(
            isLabeled ? undefined : "min-h-11 min-w-11",
            "text-destructive hover:text-destructive"
          )}
          size={buttonSize}
          variant={buttonVariant}
          onClick={() => {
            onRevokeAccess(target)
          }}
        >
          <ShieldOff className="size-4" />
          {isLabeled ? "Revoke access" : null}
        </Button>
      ) : null}

      {canManage && !isArchived && isAccessRevoked ? (
        <Button
          aria-label={isLabeled ? undefined : `Restore access for ${user.name}`}
          className={isLabeled ? undefined : "min-h-11 min-w-11"}
          size={buttonSize}
          variant={buttonVariant}
          onClick={() => {
            onRestoreAccess(target)
          }}
        >
          <ShieldCheck className="size-4" />
          {isLabeled ? "Restore access" : null}
        </Button>
      ) : null}
    </div>
  )
}
