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

import type { EnrichedAssignmentWorkItem } from "@/hooks/use-assignment-work-items.ts"

type AssignmentUnassignDialogProps = {
  workItem: EnrichedAssignmentWorkItem | null
  isSubmitting?: boolean
  onCancel: () => void
  onConfirm: () => void
}

export function AssignmentUnassignDialog({
  workItem,
  isSubmitting = false,
  onCancel,
  onConfirm,
}: AssignmentUnassignDialogProps) {
  return (
    <AlertDialog
      onOpenChange={(open) => {
        if (!open) {
          onCancel()
        }
      }}
      open={workItem !== null}
    >
      <AlertDialogContent className="max-w-[calc(100%-2rem)]">
        <AlertDialogHeader>
          <AlertDialogTitle>
            {workItem ? `Unassign ${workItem.cellNumber}?` : "Unassign cell?"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {workItem ? (
              <>
                This removes <strong>{workItem.artisanName}</strong>&apos;s assignment to cell{" "}
                <strong>{workItem.cellNumber}</strong> ({workItem.siteName} · {workItem.sectionName}
                ). They will no longer see this cell on their shift list.
              </>
            ) : null}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isSubmitting} onClick={onCancel}>
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-white hover:bg-destructive/90"
            disabled={isSubmitting}
            onClick={(event) => {
              event.preventDefault()
              onConfirm()
            }}
          >
            Unassign
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
