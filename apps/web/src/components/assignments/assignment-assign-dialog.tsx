import { useState } from "react"
import { toast } from "@/lib/toast.ts"

import { Button } from "@repo/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@repo/ui/components/dialog"
import { Field, FieldGroup, FieldLabel } from "@repo/ui/components/field"

import { ArtisanCombobox } from "@/components/assignments/artisan-combobox.tsx"
import type { UnassignedCellEntry } from "./assignment-layout-types.ts"
import {
  useCreateAssignmentMutation,
  useDeleteAssignmentMutation,
} from "@repo/domain-assignments/api"
import type { OrgUserDto } from "@repo/domain-users/schemas"
import { HeadlessApiError } from "@repo/shared/http"

export type AssignmentDialogTarget =
  | {
      kind: "reassign"
      workItem: {
        assignmentId: string
        userId: string
        siteId: string
        sectionId: string
        cellId: string
        cellNumber: string
        siteName: string
        sectionName: string
      }
    }
  | {
      kind: "assign"
      cell: UnassignedCellEntry
    }

type AssignmentAssignDialogProps = {
  open: boolean
  target: AssignmentDialogTarget | null
  artisans: OrgUserDto[]
  onOpenChange: (open: boolean) => void
  onCompleted: () => void
}

function getDefaultArtisanId(target: AssignmentDialogTarget | null): string {
  if (target?.kind === "reassign") {
    return target.workItem.userId
  }

  return ""
}

type AssignmentAssignFormProps = {
  target: AssignmentDialogTarget
  artisans: OrgUserDto[]
  onOpenChange: (open: boolean) => void
  onCompleted: () => void
}

function AssignmentAssignForm({
  target,
  artisans,
  onOpenChange,
  onCompleted,
}: AssignmentAssignFormProps) {
  const createMutation = useCreateAssignmentMutation()
  const deleteMutation = useDeleteAssignmentMutation()
  const [artisanId, setArtisanId] = useState(() => getDefaultArtisanId(target))
  const isSubmitting = createMutation.isPending || deleteMutation.isPending

  async function handleSubmit() {
    if (artisanId.length === 0) {
      return
    }

    try {
      if (target.kind === "reassign") {
        await deleteMutation.mutateAsync(target.workItem.assignmentId)
        await createMutation.mutateAsync({
          userId: artisanId,
          siteId: target.workItem.siteId,
          sectionId: target.workItem.sectionId,
          cellId: target.workItem.cellId,
        })
      } else {
        await createMutation.mutateAsync({
          userId: artisanId,
          siteId: target.cell.siteId,
          sectionId: target.cell.sectionId,
          cellId: target.cell.cell.id,
        })
      }

      toast.success(
        target.kind === "reassign"
          ? "Assignment updated."
          : "Artisan assigned to cell."
      )
      onOpenChange(false)
      onCompleted()
    } catch (error) {
      const message =
        error instanceof HeadlessApiError
          ? error.message
          : "Could not save assignment."
      toast.error(message)
    }
  }

  const title =
    target.kind === "reassign"
      ? `Reassign ${target.workItem.cellNumber}`
      : `Assign ${target.cell.cell.cellNumber}`

  const description =
    target.kind === "reassign"
      ? `${target.workItem.siteName} · ${target.workItem.sectionName}`
      : `${target.cell.siteName} · ${target.cell.sectionName}`

  return (
    <>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        {description ? (
          <p className="text-sm text-muted-foreground">{description}</p>
        ) : null}
      </DialogHeader>

      <FieldGroup>
        <Field>
          <FieldLabel>Artisan</FieldLabel>
          <ArtisanCombobox
            artisans={artisans}
            disabled={isSubmitting}
            onValueChange={setArtisanId}
            value={artisanId}
          />
        </Field>
      </FieldGroup>

      <DialogFooter>
        <Button
          disabled={isSubmitting || artisanId.length === 0}
          onClick={() => void handleSubmit()}
        >
          Save assignment
        </Button>
      </DialogFooter>
    </>
  )
}

export function AssignmentAssignDialog({
  open,
  target,
  artisans,
  onOpenChange,
  onCompleted,
}: AssignmentAssignDialogProps) {
  const dialogKey = target
    ? target.kind === "reassign"
      ? `reassign-${target.workItem.assignmentId}`
      : `assign-${target.cell.cell.id}`
    : "closed"

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent>
        {target ? (
          <AssignmentAssignForm
            artisans={artisans}
            key={dialogKey}
            onCompleted={onCompleted}
            onOpenChange={onOpenChange}
            target={target}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
