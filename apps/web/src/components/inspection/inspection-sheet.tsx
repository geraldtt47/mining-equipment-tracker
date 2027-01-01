import { useRef, useState } from "react"

import { Button } from "@repo/ui/components/button"
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@repo/ui/components/sheet"
import { Textarea } from "@repo/ui/components/textarea"
import { Separator } from "@repo/ui/components/separator"
import { cn } from "@repo/ui/lib/utils"

import {
  InspectionPhotoAttachments,
  type InspectionPhotoUploadState,
} from "@/components/inspection/inspection-photo-attachments.tsx"
import { InspectionHistoryDiscardDialog } from "@/components/inspection/inspection-history-discard-dialog.tsx"
import { InspectionSheetSkeleton } from "@/components/inspection/inspection-sheet-skeleton.tsx"
import type { InspectionDraftSyncProgress } from "@/lib/powersync/inspection-draft-sync-progress"
import { Progress } from "@repo/ui/components/progress"
import type {
  InspectionItemRow,
  InspectionPhotoRow,
} from "@/lib/powersync/inspection-repo"
import type { ComponentTemplateDto } from "@repo/domain-hierarchy/schemas"
import type { InspectionPhotoPhase } from "@repo/domain-inspections/schemas"
import {
  getInspectionScoreCssProperties,
  getScoreFillColor,
  isUnsetInspectionScore,
} from "@repo/domain-inspections/services"
import {
  formatMissingPhotoPhaseLabel,
  rgbToCss,
  scoreRequiresEvidence,
  UNSET_INSPECTION_SCORE,
} from "@repo/domain-inspections/services"
import type { InspectionValidationIssue } from "@repo/domain-inspections/services"
const SCORE_OPTIONS = [
  { value: "1", label: "1", legend: "Severely Damaged" },
  { value: "2", label: "2", legend: "Long-term Replacement" },
  { value: "3", label: "3", legend: "Monitor" },
  { value: "4", label: "4", legend: "Adequate" },
  { value: "5", label: "5", legend: "Not Inspected" },
  { value: "6", label: "NA", legend: "N/A" },
] as const

function getSelectedScoreOption(score: number) {
  return (
    SCORE_OPTIONS.find((option) => option.value === String(score)) ??
    SCORE_OPTIONS[4]
  )
}

function getComponentIssues(
  validationIssues: InspectionValidationIssue[],
  componentId: string
): InspectionValidationIssue[] {
  return validationIssues.filter((issue) => issue.componentId === componentId)
}

export type InspectionSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  components: ComponentTemplateDto[]
  items: InspectionItemRow[]
  photos: InspectionPhotoRow[]
  validationIssues: InspectionValidationIssue[]
  showValidation: boolean
  lockedComponentId: string | null
  lockedMissingPhase: InspectionPhotoPhase | null
  photoStates: Record<string, InspectionPhotoUploadState>
  onScoreChange: (itemId: string, score: number) => void
  onNotesChange: (itemId: string, notes: string) => void
  onPhotoSelected: (
    componentId: string,
    file: File,
    phase: InspectionPhotoPhase
  ) => void
  onPhotoRemoved: (photoId: string) => void
  onRetryPhotoUpload?: (photoId: string) => void
  onDiscard: () => void
  onSaveDraft: () => void
  onSubmit: () => void
  cellNumber: string
  canSubmit: boolean
  isBusy: boolean
  sheetContentReady?: boolean
  draftSyncProgress?: InspectionDraftSyncProgress
  savedLabel?: string | null
  hasMissingComponentRows?: boolean
  onContinueDraft?: () => void
  onStartNewInspection?: () => void
}

export function InspectionSheet({
  open,
  onOpenChange,
  components,
  items,
  photos,
  validationIssues,
  showValidation,
  lockedComponentId,
  lockedMissingPhase,
  photoStates,
  onScoreChange,
  onNotesChange,
  onPhotoSelected,
  onPhotoRemoved,
  onRetryPhotoUpload,
  onDiscard,
  onSaveDraft,
  onSubmit,
  cellNumber,
  canSubmit,
  isBusy,
  sheetContentReady = true,
  draftSyncProgress,
  savedLabel = null,
  hasMissingComponentRows = false,
  onContinueDraft,
  onStartNewInspection,
}: InspectionSheetProps) {
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({})
  const [discardDialogOpen, setDiscardDialogOpen] = useState(false)

  function handleSubmitClick() {
    if (!canSubmit) {
      const firstInvalidComponentId = validationIssues[0]?.componentId
      if (firstInvalidComponentId) {
        sectionRefs.current[firstInvalidComponentId]?.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
        })
      }
    }
    onSubmit()
  }

  return (
    <>
      <Sheet onOpenChange={onOpenChange} open={open}>
        <SheetContent
          className="flex w-full min-w-0 flex-col data-[side=right]:sm:w-[34rem] data-[side=right]:sm:max-w-[min(34rem,90vw)]"
          side="right"
        >
          <SheetHeader className="border-b">
            <SheetTitle>Inspection Sheet</SheetTitle>
          </SheetHeader>
          <div className="flex min-w-0 flex-1 flex-col gap-4 overflow-x-hidden overflow-y-auto p-4">
            {!sheetContentReady ? (
              <InspectionSheetSkeleton
                rowCount={Math.max(components.length, 3)}
              />
            ) : null}
            {sheetContentReady && hasMissingComponentRows ? (
              <div
                className="rounded-lg border border-amber-500/50 bg-amber-500/10 px-3 py-2 text-sm text-amber-950 dark:text-amber-100"
                role="status"
              >
                <p>
                  This draft is missing score rows for one or more components.
                  That usually happens when the site template finished loading
                  after the sheet opened, or when an older draft predates new
                  components.
                </p>
                <p className="mt-2">
                  {onContinueDraft ? (
                    <button
                      className="font-medium text-amber-950 underline underline-offset-2 hover:text-amber-900 dark:text-amber-50 dark:hover:text-white"
                      disabled={isBusy}
                      type="button"
                      onClick={onContinueDraft}
                    >
                      Continue
                    </button>
                  ) : null}
                  {onContinueDraft && onStartNewInspection ? (
                    <span
                      aria-hidden
                      className="mx-1 text-amber-800/80 dark:text-amber-200/80"
                    >
                      ·
                    </span>
                  ) : null}
                  {onStartNewInspection ? (
                    <button
                      className="font-medium text-amber-950 underline underline-offset-2 hover:text-amber-900 dark:text-amber-50 dark:hover:text-white"
                      disabled={isBusy}
                      type="button"
                      onClick={onStartNewInspection}
                    >
                      Start New Inspection
                    </button>
                  ) : null}
                </p>
              </div>
            ) : null}
            {sheetContentReady
              ? components.map((component) => {
                  const item = items.find(
                    (candidate) => candidate.component_id === component.id
                  )
                  const score = item?.score ?? 0
                  const isUnsetScore = isUnsetInspectionScore(score)
                  const selectedOption = isUnsetScore
                    ? null
                    : getSelectedScoreOption(score)
                  const showEvidence = scoreRequiresEvidence(score)
                  const componentIssues = getComponentIssues(
                    validationIssues,
                    component.id
                  )
                  const hasValidationError =
                    showValidation && componentIssues.length > 0
                  const isLockedSection = lockedComponentId === component.id
                  const isOtherSectionLocked =
                    lockedComponentId !== null &&
                    lockedComponentId !== component.id
                  const componentPhotos = photos.filter(
                    (photo) =>
                      photo.component_id === component.id &&
                      (photo.phase ?? "BEFORE") === "BEFORE"
                  )
                  const componentAfterPhotos = photos.filter(
                    (photo) =>
                      photo.component_id === component.id &&
                      (photo.phase ?? "BEFORE") === "AFTER"
                  )
                  const notesInvalid =
                    hasValidationError &&
                    componentIssues.some((issue) =>
                      issue.message.includes("damage notes")
                    )
                  const photoInvalid =
                    hasValidationError &&
                    componentIssues.some((issue) =>
                      issue.message.includes("photo")
                    )

                  return (
                    <section
                      className={cn(
                        "rounded-lg border p-4 transition-colors",
                        hasValidationError &&
                          "border-destructive ring-2 ring-destructive/20",
                        isOtherSectionLocked && "pointer-events-none opacity-50"
                      )}
                      key={component.id}
                      ref={(element) => {
                        sectionRefs.current[component.id] = element
                      }}
                    >
                      <h2 className="mb-1 font-medium">{component.name}</h2>
                      {hasValidationError ? (
                        <ul className="mb-2 space-y-0.5 text-sm text-destructive">
                          {componentIssues.map((issue) => (
                            <li key={issue.message}>{issue.message}</li>
                          ))}
                        </ul>
                      ) : null}
                      {isLockedSection ? (
                        <p className="mb-2 text-sm text-muted-foreground">
                          {lockedMissingPhase
                            ? `Add a ${formatMissingPhotoPhaseLabel(lockedMissingPhase)} photo before continuing to other components`
                            : "Add required photos before continuing to other components"}
                        </p>
                      ) : null}
                      <div className="flex w-full gap-1.5">
                        {SCORE_OPTIONS.map((option) => {
                          const optionScore = Number(option.value)
                          const isSelected =
                            !isUnsetScore && String(score) === option.value

                          return (
                            <button
                              key={option.value}
                              aria-label={`${option.label} ${option.legend}`}
                              aria-pressed={isSelected}
                              className={cn(
                                "flex aspect-square min-h-11 min-w-0 flex-1 items-center justify-center rounded-lg border text-lg font-semibold transition-colors motion-reduce:transition-none",
                                "focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                                isSelected
                                  ? "border-transparent shadow-sm"
                                  : "border-border bg-background hover:bg-muted/60"
                              )}
                              disabled={isOtherSectionLocked || !item}
                              style={
                                isSelected
                                  ? getInspectionScoreCssProperties(optionScore)
                                  : undefined
                              }
                              type="button"
                              onClick={() => {
                                if (item) {
                                  onScoreChange(
                                    item.id,
                                    isSelected
                                      ? UNSET_INSPECTION_SCORE
                                      : optionScore
                                  )
                                }
                              }}
                            >
                              {option.label}
                            </button>
                          )
                        })}
                      </div>
                      <p className="mt-2 text-sm font-medium">
                        {isUnsetScore ? (
                          <span className="font-normal text-muted-foreground">
                            Select a score
                          </span>
                        ) : (
                          <>
                            <span className="text-foreground">
                              {selectedOption?.label}
                            </span>
                            <span className="text-foreground"> · </span>
                            <span
                              style={{
                                color: rgbToCss(getScoreFillColor(score)),
                              }}
                            >
                              {selectedOption?.legend}
                            </span>
                          </>
                        )}
                      </p>
                      {showEvidence ? (
                        <div className="mt-3 flex flex-col gap-2">
                          <Textarea
                            aria-invalid={notesInvalid}
                            className={cn(notesInvalid && "border-destructive")}
                            onChange={(event) => {
                              if (item) {
                                onNotesChange(item.id, event.target.value)
                              }
                            }}
                            placeholder="Damage Notes"
                            value={item?.damage_notes ?? ""}
                          />
                          <div
                            className={cn(
                              photoInvalid &&
                                "rounded-md ring-2 ring-destructive/20"
                            )}
                          >
                            <InspectionPhotoAttachments
                              componentId={component.id}
                              disabled={isOtherSectionLocked}
                              label="Before"
                              onPhotoRemoved={onPhotoRemoved}
                              onPhotoSelected={onPhotoSelected}
                              onRetryPhotoUpload={onRetryPhotoUpload}
                              phase="BEFORE"
                              photoStates={photoStates}
                              photos={componentPhotos.map((photo) => ({
                                id: photo.id,
                                fileName:
                                  photo.storage_key.split("/").pop() ||
                                  "Before photo",
                              }))}
                            />
                          </div>
                          <Separator className="my-2" />
                          <div
                            className={cn(
                              photoInvalid &&
                                "rounded-md ring-2 ring-destructive/20"
                            )}
                          >
                            <InspectionPhotoAttachments
                              componentId={component.id}
                              disabled={isOtherSectionLocked}
                              label="After"
                              onPhotoRemoved={onPhotoRemoved}
                              onPhotoSelected={onPhotoSelected}
                              onRetryPhotoUpload={onRetryPhotoUpload}
                              phase="AFTER"
                              photoStates={photoStates}
                              photos={componentAfterPhotos.map((photo) => ({
                                id: photo.id,
                                fileName:
                                  photo.storage_key.split("/").pop() ||
                                  "After photo",
                              }))}
                            />
                          </div>
                        </div>
                      ) : null}
                    </section>
                  )
                })
              : null}
          </div>
          <SheetFooter className="flex flex-col gap-3 border-t">
            {savedLabel ? (
              <p className="px-1 text-sm text-foreground">{savedLabel}</p>
            ) : null}
            {draftSyncProgress?.showProgress ? (
              <div className="w-full space-y-1.5 px-1">
                <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>{draftSyncProgress.label}</span>
                  <span>
                    {draftSyncProgress.completedSteps}/
                    {draftSyncProgress.totalSteps}
                  </span>
                </div>
                <Progress
                  aria-label="Inspection sync progress"
                  aria-valuemax={100}
                  aria-valuemin={0}
                  aria-valuenow={draftSyncProgress.percent}
                  value={draftSyncProgress.percent}
                />
              </div>
            ) : null}
            <div className="flex w-full flex-row gap-2">
              <Button
                className="flex-1"
                disabled={isBusy}
                onClick={() => {
                  setDiscardDialogOpen(true)
                }}
                type="button"
                variant="outline"
              >
                Discard
              </Button>
              <Button
                className="flex-1 border-primary text-primary hover:bg-primary/10 hover:text-primary"
                disabled={isBusy}
                onClick={onSaveDraft}
                type="button"
                variant="outline"
              >
                Save Draft
              </Button>
              <Button
                aria-disabled={!canSubmit || isBusy}
                className={cn(
                  "flex-1",
                  (!canSubmit || isBusy) && "pointer-events-auto opacity-50"
                )}
                disabled={isBusy}
                onClick={handleSubmitClick}
                title={
                  !canSubmit &&
                  draftSyncProgress &&
                  !draftSyncProgress.readyForSubmit
                    ? draftSyncProgress.label
                    : undefined
                }
                type="button"
              >
                Submit
              </Button>
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>
      <InspectionHistoryDiscardDialog
        cellNumber={cellNumber}
        isPending={isBusy}
        onConfirm={onDiscard}
        onOpenChange={setDiscardDialogOpen}
        open={discardDialogOpen}
      />
    </>
  )
}
