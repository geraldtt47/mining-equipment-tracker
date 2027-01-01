import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@repo/ui/components/alert-dialog"
import type { AppRole } from "@repo/shared/schemas/roles"

export type RoleChangeConfirmState = {
  userId: string
  userName: string
  currentRole: AppRole
  nextRole: AppRole
  nextCanCreateSites?: boolean
  currentCanCreateSites?: boolean
}

type RoleChangeConfirmDialogProps = {
  pendingChange: RoleChangeConfirmState | null
  onCancel: () => void
  onConfirm: () => void
}

function describeRoleChange(change: RoleChangeConfirmState): string {
  const parts: string[] = []

  if (change.currentRole !== change.nextRole) {
    parts.push(`role from ${change.currentRole} to ${change.nextRole}`)
  }

  if (change.nextCanCreateSites && !change.currentCanCreateSites) {
    parts.push("grant site creation permission")
  }

  return parts.join(" and ")
}

export function RoleChangeConfirmDialog({
  pendingChange,
  onCancel,
  onConfirm,
}: RoleChangeConfirmDialogProps) {
  return (
    <AlertDialog
      onOpenChange={(open) => {
        if (!open) {
          onCancel()
        }
      }}
      open={pendingChange !== null}
    >
      <AlertDialogContent className="max-w-[calc(100%-2rem)]">
        <AlertDialogHeader>
          <AlertDialogTitle>Increase user access?</AlertDialogTitle>
          <AlertDialogDescription>
            {pendingChange
              ? `You are about to update ${pendingChange.userName}: ${describeRoleChange(pendingChange)}. This gives them more control in ConMon.`
              : null}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={onCancel}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              onConfirm()
            }}
          >
            Confirm change
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
