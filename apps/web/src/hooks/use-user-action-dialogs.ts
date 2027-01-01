import { useState } from "react"
import { toast } from "@/lib/toast.ts"
import {
  useArchiveUserMutation,
  useRestoreUserAccessMutation,
  useRestoreUserMutation,
  useRevokeUserAccessMutation,
} from "@repo/domain-users/api"
import { HeadlessApiError } from "@repo/shared/http"

export type UserActionTarget = {
  id: string
  name: string
  archivedAt: string | null
  accessRevoked: boolean
}

export function useUserActionDialogs() {
  const archiveUserMutation = useArchiveUserMutation()
  const restoreUserMutation = useRestoreUserMutation()
  const revokeAccessMutation = useRevokeUserAccessMutation()
  const restoreAccessMutation = useRestoreUserAccessMutation()

  const [archiveTarget, setArchiveTarget] = useState<UserActionTarget | null>(
    null
  )
  const [restoreTarget, setRestoreTarget] = useState<UserActionTarget | null>(
    null
  )
  const [revokeTarget, setRevokeTarget] = useState<UserActionTarget | null>(
    null
  )
  const [restoreAccessTarget, setRestoreAccessTarget] =
    useState<UserActionTarget | null>(null)

  function openArchiveDialog(user: UserActionTarget) {
    setArchiveTarget(user)
  }

  function openRestoreDialog(user: UserActionTarget) {
    setRestoreTarget(user)
  }

  function openRevokeDialog(user: UserActionTarget) {
    setRevokeTarget(user)
  }

  function openRestoreAccessDialog(user: UserActionTarget) {
    setRestoreAccessTarget(user)
  }

  async function handleArchiveUser() {
    if (!archiveTarget) {
      return
    }

    try {
      await archiveUserMutation.mutateAsync(archiveTarget.id)
      setArchiveTarget(null)
      toast.success("User archived.")
    } catch (error) {
      const message =
        error instanceof HeadlessApiError
          ? error.message
          : "Could not archive user"
      toast.error(message)
    }
  }

  async function handleRestoreUser() {
    if (!restoreTarget) {
      return
    }

    try {
      await restoreUserMutation.mutateAsync(restoreTarget.id)
      setRestoreTarget(null)
      toast.success("User restored.")
    } catch (error) {
      const message =
        error instanceof HeadlessApiError
          ? error.message
          : "Could not restore user"
      toast.error(message)
    }
  }

  async function handleRevokeAccess() {
    if (!revokeTarget) {
      return
    }

    try {
      await revokeAccessMutation.mutateAsync(revokeTarget.id)
      setRevokeTarget(null)
      toast.success("Platform access revoked.")
    } catch (error) {
      const message =
        error instanceof HeadlessApiError
          ? error.message
          : "Could not revoke access"
      toast.error(message)
    }
  }

  async function handleRestoreAccess() {
    if (!restoreAccessTarget) {
      return
    }

    try {
      await restoreAccessMutation.mutateAsync(restoreAccessTarget.id)
      setRestoreAccessTarget(null)
      toast.success("Platform access restored.")
    } catch (error) {
      const message =
        error instanceof HeadlessApiError
          ? error.message
          : "Could not restore access"
      toast.error(message)
    }
  }

  return {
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
    openArchiveDialog,
    openRestoreDialog,
    openRevokeDialog,
    openRestoreAccessDialog,
    handleArchiveUser,
    handleRestoreUser,
    handleRevokeAccess,
    handleRestoreAccess,
  }
}
