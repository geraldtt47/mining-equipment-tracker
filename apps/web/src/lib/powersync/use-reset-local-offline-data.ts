import { useState } from "react"
import { toast } from "@/lib/toast.ts"

import { resetPowerSyncLocalData } from "./powersync-singleton"

export function useResetLocalOfflineData() {
  const [isResetting, setIsResetting] = useState(false)

  async function resetLocalOfflineData() {
    const confirmed = window.confirm(
      "Clear all local offline data on this device? Unsynced drafts and pending photos will be removed."
    )
    if (!confirmed) {
      return
    }

    setIsResetting(true)
    try {
      await resetPowerSyncLocalData()
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not clear local data"
      toast.error(message)
      setIsResetting(false)
    }
  }

  return {
    isResetting,
    resetLocalOfflineData,
  }
}
