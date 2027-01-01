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
import type { useUserActionDialogs } from "@/hooks/use-user-action-dialogs.ts"

type UserActionDialogsProps = ReturnType<typeof useUserActionDialogs>

export function UserActionDialogs({
  archiveTarget,
  setArchiveTarget,
  restoreTarget,
  setRestoreTarget,
  revokeTarget,
  setRevokeTarget,
  restoreAccessTarget,
  setRestoreAccessTarget,
  archiveUserMutation,
  restoreUserMutation,
  revokeAccessMutation,
  restoreAccessMutation,
  handleArchiveUser,
  handleRestoreUser,
  handleRevokeAccess,
  handleRestoreAccess,
}: UserActionDialogsProps) {
  return (
    <>
      <AlertDialog
        open={archiveTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setArchiveTarget(null)
          }
        }}
      >
        <AlertDialogContent className="max-w-[calc(100%-2rem)]">
          <AlertDialogHeader>
            <AlertDialogTitle>Archive user?</AlertDialogTitle>
            <AlertDialogDescription>
              {archiveTarget
                ? `${archiveTarget.name} will be hidden from the active users list and cannot sign in. Their inspections and reports are kept.`
                : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={archiveUserMutation.isPending}
              onClick={() => {
                void handleArchiveUser()
              }}
            >
              Archive user
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={restoreTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRestoreTarget(null)
          }
        }}
      >
        <AlertDialogContent className="max-w-[calc(100%-2rem)]">
          <AlertDialogHeader>
            <AlertDialogTitle>Restore user?</AlertDialogTitle>
            <AlertDialogDescription>
              {restoreTarget
                ? `${restoreTarget.name} will return to the active users list and can sign in again.`
                : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={restoreUserMutation.isPending}
              onClick={() => {
                void handleRestoreUser()
              }}
            >
              Restore user
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={revokeTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRevokeTarget(null)
          }
        }}
      >
        <AlertDialogContent className="max-w-[calc(100%-2rem)]">
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke platform access?</AlertDialogTitle>
            <AlertDialogDescription>
              {revokeTarget
                ? `${revokeTarget.name} will be signed out immediately and cannot sign in until access is restored.`
                : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={revokeAccessMutation.isPending}
              onClick={() => {
                void handleRevokeAccess()
              }}
            >
              Revoke access
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={restoreAccessTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRestoreAccessTarget(null)
          }
        }}
      >
        <AlertDialogContent className="max-w-[calc(100%-2rem)]">
          <AlertDialogHeader>
            <AlertDialogTitle>Restore platform access?</AlertDialogTitle>
            <AlertDialogDescription>
              {restoreAccessTarget
                ? `${restoreAccessTarget.name} will be able to sign in again.`
                : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={restoreAccessMutation.isPending}
              onClick={() => {
                void handleRestoreAccess()
              }}
            >
              Restore access
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
