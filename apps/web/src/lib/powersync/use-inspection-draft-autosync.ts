import { useCallback, useEffect, useRef } from "react"
import type { PowerSyncDatabase } from "@powersync/web"

import { syncInspectionDraftToServer } from "./ensure-inspection-uploaded"

const AUTOSYNC_DEBOUNCE_MS = 600

export function useInspectionDraftAutosync(database: PowerSyncDatabase | null) {
  const timeoutRef = useRef<number | undefined>(undefined)

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== undefined) {
        window.clearTimeout(timeoutRef.current)
      }
    }
  }, [])

  const syncNow = useCallback(
    async (inspectionId: string) => {
      if (!database) {
        return
      }

      await syncInspectionDraftToServer(database, inspectionId)
    },
    [database]
  )

  const scheduleSync = useCallback(
    (inspectionId: string) => {
      if (!database) {
        return
      }

      if (timeoutRef.current !== undefined) {
        window.clearTimeout(timeoutRef.current)
      }

      timeoutRef.current = window.setTimeout(() => {
        void syncInspectionDraftToServer(database, inspectionId).catch((error) => {
          console.warn("Inspection draft autosync failed", error)
        })
      }, AUTOSYNC_DEBOUNCE_MS)
    },
    [database]
  )

  return { scheduleSync, syncNow }
}
