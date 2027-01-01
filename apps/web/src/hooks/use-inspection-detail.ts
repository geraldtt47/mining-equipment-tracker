import { useEffect, useState } from "react"

import { usePowerSyncDb } from "@/lib/powersync/powersync-context"
import {
  getInspectionById,
  getInspectionItems,
  getInspectionPhotos,
  type InspectionItemRow,
  type InspectionPhotoRow,
  type InspectionRow,
} from "@/lib/powersync/inspection-repo"
import { apiRequest } from "@repo/shared/http"

type InspectionDetailPayload = {
  inspection: InspectionRow
  items: InspectionItemRow[]
  photos: InspectionPhotoRow[]
}

export function useInspectionDetail(input: {
  siteId: string | undefined
  inspectionId: string | undefined
}) {
  const powerSync = usePowerSyncDb()
  const [inspection, setInspection] = useState<InspectionRow | null>(null)
  const [items, setItems] = useState<InspectionItemRow[]>([])
  const [photos, setPhotos] = useState<InspectionPhotoRow[]>([])
  const [isPending, setIsPending] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function loadInspectionDetail() {
      if (!input.siteId || !input.inspectionId) {
        setIsPending(false)
        return
      }

      setIsPending(true)
      setError(null)

      if (powerSync) {
        const localInspection = await getInspectionById(
          powerSync,
          input.inspectionId
        )

        if (localInspection?.status === "SUBMITTED") {
          const [localItems, localPhotos] = await Promise.all([
            getInspectionItems(powerSync, input.inspectionId),
            getInspectionPhotos(powerSync, input.inspectionId),
          ])

          if (!cancelled) {
            setInspection(localInspection)
            setItems(localItems)
            setPhotos(localPhotos)
            setIsPending(false)
            return
          }
        }
      }

      try {
        const payload = await apiRequest<InspectionDetailPayload>(
          `/api/sites/${input.siteId}/inspections/${input.inspectionId}`
        )

        if (!cancelled) {
          setInspection(payload.inspection)
          setItems(payload.items)
          setPhotos(payload.photos)
        }
      } catch {
        if (!cancelled) {
          setInspection(null)
          setItems([])
          setPhotos([])
          setError("Inspection not found or you do not have access.")
        }
      } finally {
        if (!cancelled) {
          setIsPending(false)
        }
      }
    }

    void loadInspectionDetail()

    return () => {
      cancelled = true
    }
  }, [input.inspectionId, input.siteId, powerSync])

  return {
    inspection,
    items,
    photos,
    isPending,
    error,
  }
}
