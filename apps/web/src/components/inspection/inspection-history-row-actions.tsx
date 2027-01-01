import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { BarChart3, Trash2 } from "lucide-react"

import { toast } from "@/lib/toast.ts"

import { InspectionHistoryDiscardDialog } from "@/components/inspection/inspection-history-discard-dialog.tsx"
import { LinkButton } from "@/components/link-button.tsx"
import type { EnrichedArtisanHistoryRow } from "@/lib/inspections/enrich-artisan-history.ts"
import {
  DiscardDraftInspectionError,
  discardDraftInspection,
} from "@/lib/powersync/inspection-repo.ts"
import { usePowerSyncDb } from "@/lib/powersync/powersync-context"
import { getSessionAppRole } from "@/lib/session-app-role.ts"
import { authClient } from "@/lib/auth-client.ts"
import { Button } from "@repo/ui/components/button"
import { parseAppRole } from "@repo/domain-users/services"

type InspectionHistoryRowActionsProps = {
  row: EnrichedArtisanHistoryRow
  userId: string
}

function canViewInspectionScores(
  row: EnrichedArtisanHistoryRow,
  userId: string,
  showOthers: boolean
): boolean {
  if (row.inspection.status !== "SUBMITTED") {
    return false
  }

  if (showOthers) {
    return true
  }

  return row.inspection.artisan_id === userId
}

export function InspectionHistoryRowActions({
  row,
  userId,
}: InspectionHistoryRowActionsProps) {
  const { data: session } = authClient.useSession()
  const appRole = parseAppRole(getSessionAppRole(session?.user))
  const showOthers = appRole === "ADMIN" || appRole === "MANAGER"
  const powerSync = usePowerSyncDb()
  const queryClient = useQueryClient()
  const [discardDialogOpen, setDiscardDialogOpen] = useState(false)
  const [isDiscarding, setIsDiscarding] = useState(false)

  const siteId = row.siteId
  const cellId = row.inspection.cell_id
  const inspectionId = row.inspection.id

  const showContinue =
    row.inspection.status === "DRAFT" && row.inspection.artisan_id === userId
  const showViewScores = canViewInspectionScores(row, userId, showOthers)

  if (!siteId || (!showContinue && !showViewScores)) {
    return null
  }

  async function handleDiscardDraft(): Promise<void> {
    setIsDiscarding(true)
    try {
      await discardDraftInspection({
        database: powerSync,
        inspectionId,
        artisanId: userId,
      })
      await queryClient.invalidateQueries({ queryKey: ["artisan-inspections"] })
      setDiscardDialogOpen(false)
      toast.success("Draft inspection discarded.")
    } catch (error) {
      const message =
        error instanceof DiscardDraftInspectionError
          ? error.message
          : "Could not discard draft inspection."
      toast.error(message)
    } finally {
      setIsDiscarding(false)
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-end gap-2">
        {showContinue ? (
          <>
            <LinkButton
              showNavIcon={false}
              size="sm"
              to={`/sites/${siteId}/cells/${cellId}`}
              variant="outline"
            >
              Continue
            </LinkButton>
            <Button
              aria-label={`Discard draft inspection for ${row.cellNumber}`}
              className="text-destructive hover:text-destructive"
              disabled={isDiscarding}
              onClick={() => {
                setDiscardDialogOpen(true)
              }}
              size="icon-sm"
              variant="outline"
            >
              <Trash2 className="size-4" />
            </Button>
          </>
        ) : null}
        {showViewScores ? (
          <LinkButton
            showNavIcon={false}
            size="sm"
            to={`/sites/${siteId}/cells/${cellId}/inspections/${inspectionId}`}
            variant="outline"
          >
            <BarChart3 className="size-4" />
            View scores
          </LinkButton>
        ) : null}
      </div>

      {showContinue ? (
        <InspectionHistoryDiscardDialog
          cellNumber={row.cellNumber}
          isPending={isDiscarding}
          onConfirm={() => {
            void handleDiscardDraft()
          }}
          onOpenChange={setDiscardDialogOpen}
          open={discardDialogOpen}
        />
      ) : null}
    </>
  )
}
