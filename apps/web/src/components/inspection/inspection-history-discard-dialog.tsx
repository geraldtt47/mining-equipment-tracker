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

type InspectionHistoryDiscardDialogProps = {
  open: boolean
  cellNumber: string
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}

export function InspectionHistoryDiscardDialog({
  open,
  cellNumber,
  isPending,
  onOpenChange,
  onConfirm,
}: InspectionHistoryDiscardDialogProps) {
  return (
    <AlertDialog onOpenChange={onOpenChange} open={open}>
      <AlertDialogContent className="max-w-[calc(100%-2rem)]">
        <AlertDialogHeader>
          <AlertDialogTitle>Discard draft inspection?</AlertDialogTitle>
          <AlertDialogDescription>
            This removes the draft for cell {cellNumber}, including scores, notes, and photos stored
            on this device. This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={isPending}
            onClick={() => {
              onConfirm()
            }}
            variant="destructive"
          >
            Discard draft
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
