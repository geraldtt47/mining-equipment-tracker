import { useState } from "react"

import { Badge } from "@repo/ui/components/badge"
import { Button } from "@repo/ui/components/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@repo/ui/components/empty"
import { cn } from "@repo/ui/lib/utils"

import {
  AssignmentAssignDialog,
  type AssignmentDialogTarget,
} from "@/components/assignments/assignment-assign-dialog.tsx"
import { AssignmentUnassignDialog } from "@/components/assignments/assignment-unassign-dialog.tsx"
import { removeAssignment } from "@/components/assignments/assignment-mutations.ts"
import { AssignmentFiltersBar } from "@/components/assignments/assignment-filters-bar.tsx"
import type {
  AssignmentLayoutProps,
  UnassignedCellEntry,
} from "@/components/assignments/assignment-layout-types.ts"
import { LinkButton } from "@/components/link-button.tsx"
import type { EnrichedAssignmentWorkItem } from "@/hooks/use-assignment-work-items.ts"
import { useDeleteAssignmentMutation } from "@repo/domain-assignments/api"
import { getAssignmentUrgency } from "@repo/domain-assignments/services"
import {
  getConditionLabel,
  getInspectionScoreCssProperties,
} from "@repo/domain-inspections/services"

function urgencyLabel(workItem: EnrichedAssignmentWorkItem): string {
  const urgency = getAssignmentUrgency(workItem)

  if (urgency === "critical") {
    return "Critical"
  }

  if (urgency === "due") {
    return "Due"
  }

  return "OK"
}

type AssignedAssignmentRowProps = {
  workItem: EnrichedAssignmentWorkItem
  onReassign: (workItem: EnrichedAssignmentWorkItem) => void
  onUnassign: (workItem: EnrichedAssignmentWorkItem) => void
}

function AssignedAssignmentRow({
  workItem,
  onReassign,
  onUnassign,
}: AssignedAssignmentRowProps) {
  return (
    <li className="flex flex-col gap-3 bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-1">
        <p className="font-mono text-base font-semibold">
          {workItem.cellNumber}
        </p>
        <p className="text-sm text-muted-foreground">
          {workItem.siteName} · {workItem.sectionName}
        </p>
        <p className="text-sm">
          <span className="font-semibold">Assigned Artisan:</span>{" "}
          {workItem.artisanName}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          onClick={() => onReassign(workItem)}
          size="sm"
          variant="outline"
        >
          Reassign
        </Button>
        <Button
          className="border-destructive text-destructive hover:bg-destructive/10"
          onClick={() => onUnassign(workItem)}
          size="sm"
          variant="outline"
        >
          Unassign
        </Button>
        <LinkButton
          size="sm"
          to={`/sites/${workItem.siteId}/cells/${workItem.cellId}`}
          variant="outline"
        >
          Open
        </LinkButton>
      </div>
    </li>
  )
}

type UnassignedCellRowProps = {
  entry: UnassignedCellEntry
  onAssign: (entry: UnassignedCellEntry) => void
}

function UnassignedCellRow({ entry, onAssign }: UnassignedCellRowProps) {
  return (
    <li className="flex flex-col gap-3 border-dashed border-muted-foreground/30 bg-muted/30 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-mono text-base font-semibold">
            {entry.cell.cellNumber}
          </p>
          <Badge className="text-muted-foreground" variant="outline">
            Unassigned
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          {entry.siteName} · {entry.sectionName}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => onAssign(entry)} size="sm" variant="outline">
          Assign
        </Button>
        <LinkButton
          size="sm"
          to={`/sites/${entry.siteId}/cells/${entry.cell.id}`}
          variant="outline"
        >
          Open
        </LinkButton>
      </div>
    </li>
  )
}

type ArtisanAssignmentRowProps = {
  workItem: EnrichedAssignmentWorkItem
}

function ArtisanAssignmentRow({ workItem }: ArtisanAssignmentRowProps) {
  const urgency = getAssignmentUrgency(workItem)
  const scoreStyle =
    workItem.worstScore != null
      ? getInspectionScoreCssProperties(workItem.worstScore)
      : null

  return (
    <li className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <div
          aria-hidden
          className="mt-1 h-10 w-1 shrink-0 rounded-full"
          style={{
            backgroundColor: scoreStyle?.backgroundColor ?? "var(--border)",
          }}
        />
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-mono text-base font-semibold">
              {workItem.cellNumber}
            </p>
            <Badge
              className={cn(
                urgency === "critical" && "bg-red-600 text-black",
                urgency === "due" && "bg-amber-100 text-amber-900",
                urgency === "ok" && "bg-emerald-100 text-emerald-900"
              )}
              variant="outline"
            >
              {urgencyLabel(workItem)}
            </Badge>
            {scoreStyle ? (
              <Badge
                className="border-transparent"
                style={scoreStyle}
                variant="outline"
              >
                {getConditionLabel(workItem.worstScore!)}
              </Badge>
            ) : null}
          </div>
          <p className="text-sm text-muted-foreground">
            {workItem.siteName} · {workItem.sectionName}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <LinkButton
          size="sm"
          to={`/sites/${workItem.siteId}/cells/${workItem.cellId}`}
          variant="outline"
        >
          Open
        </LinkButton>
      </div>
    </li>
  )
}

export function AssignmentPriorityQueueLayout({
  mode,
  workItems,
  unassignedCells,
  sites,
  sections,
  artisans,
  filters,
  onFiltersChange,
  onAssignmentChanged,
}: AssignmentLayoutProps) {
  const deleteMutation = useDeleteAssignmentMutation()
  const [dialogTarget, setDialogTarget] =
    useState<AssignmentDialogTarget | null>(null)
  const [pendingUnassign, setPendingUnassign] =
    useState<EnrichedAssignmentWorkItem | null>(null)

  const assignmentStatus = filters.assignmentStatus ?? "all"
  const showAssigned =
    mode !== "manager" ||
    assignmentStatus === "all" ||
    assignmentStatus === "assigned"
  const showUnassigned =
    mode === "manager" &&
    (assignmentStatus === "all" || assignmentStatus === "unassigned")
  const visibleAssignedItems = showAssigned ? workItems : []
  const visibleUnassignedCells = showUnassigned ? unassignedCells : []
  const hasAssignedItems = visibleAssignedItems.length > 0
  const hasUnassignedCells = visibleUnassignedCells.length > 0
  const isEmpty = !hasAssignedItems && !hasUnassignedCells

  async function handleConfirmUnassign() {
    if (!pendingUnassign) {
      return
    }

    await removeAssignment(pendingUnassign, (assignmentId) =>
      deleteMutation.mutateAsync(assignmentId)
    )
    setPendingUnassign(null)
    onAssignmentChanged()
  }

  return (
    <div className="flex flex-col gap-4">
      <AssignmentFiltersBar
        artisans={artisans}
        filters={filters}
        mode={mode}
        onFiltersChange={onFiltersChange}
        sections={sections}
        sites={sites}
      />

      {isEmpty ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>
              {mode === "artisan" ? "No Shift Assignments" : "Queue is empty"}
            </EmptyTitle>
            <EmptyDescription>
              {mode === "artisan"
                ? "A manager will assign you to flotation cells for this shift."
                : "No cells match the current filters."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="flex flex-col gap-4">
          {hasAssignedItems ? (
            <ul className="flex flex-col divide-y divide-border/70 overflow-hidden rounded-lg border">
              {visibleAssignedItems.map((workItem) =>
                mode === "manager" ? (
                  <AssignedAssignmentRow
                    key={`${workItem.assignmentId}-${workItem.cellId}`}
                    onReassign={(item) => {
                      setDialogTarget({
                        kind: "reassign",
                        workItem: {
                          assignmentId: item.assignmentId,
                          userId: item.userId,
                          siteId: item.siteId,
                          sectionId: item.sectionId,
                          cellId: item.cellId,
                          cellNumber: item.cellNumber,
                          siteName: item.siteName,
                          sectionName: item.sectionName,
                        },
                      })
                    }}
                    onUnassign={setPendingUnassign}
                    workItem={workItem}
                  />
                ) : (
                  <ArtisanAssignmentRow
                    key={`${workItem.assignmentId}-${workItem.cellId}`}
                    workItem={workItem}
                  />
                )
              )}
            </ul>
          ) : null}

          {hasAssignedItems &&
          hasUnassignedCells &&
          assignmentStatus === "all" ? (
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Unassigned cells
            </p>
          ) : null}

          {hasUnassignedCells ? (
            <ul className="flex flex-col divide-y divide-border/70 overflow-hidden rounded-lg border border-dashed">
              {visibleUnassignedCells.map((entry) => (
                <UnassignedCellRow
                  entry={entry}
                  key={entry.cell.id}
                  onAssign={(cellEntry) => {
                    setDialogTarget({
                      kind: "assign",
                      cell: cellEntry,
                    })
                  }}
                />
              ))}
            </ul>
          ) : null}
        </div>
      )}

      <AssignmentAssignDialog
        artisans={artisans}
        onCompleted={onAssignmentChanged}
        onOpenChange={(open) => {
          if (!open) {
            setDialogTarget(null)
          }
        }}
        open={dialogTarget !== null}
        target={dialogTarget}
      />

      <AssignmentUnassignDialog
        isSubmitting={deleteMutation.isPending}
        onCancel={() => {
          setPendingUnassign(null)
        }}
        onConfirm={() => {
          void handleConfirmUnassign()
        }}
        workItem={pendingUnassign}
      />
    </div>
  )
}
