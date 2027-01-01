/* oxlint-disable complexity -- inspection validation rules migrated from legacy core */
import type {
  InspectionItemInput,
  InspectionPhotoInput,
  InspectionPhotoPhase,
} from "../schemas/inspection"
import {
  DEFAULT_INSPECTION_EVIDENCE_REQUIREMENTS,
  type InspectionEvidenceRequirements,
} from "@repo/shared/schemas/inspection-evidence"

export const SCORE_REQUIRES_PHOTO = 2
export const UNSET_INSPECTION_SCORE = 0

export type InspectionValidationIssue = {
  componentId: string
  message: string
}

export type InspectionPhotoEvidenceInput = Pick<
  InspectionPhotoInput,
  "componentId"
> & {
  phase?: InspectionPhotoPhase
  storageKey?: string
}

export function isUnsetInspectionScore(score: number): boolean {
  return score === UNSET_INSPECTION_SCORE
}

export function scoreRequiresEvidence(score: number): boolean {
  return score >= 1 && score <= SCORE_REQUIRES_PHOTO
}

export function componentHasPhotoEvidence(
  photos: InspectionPhotoEvidenceInput[],
  componentId: string
): boolean {
  return photos.some((photo) => photo.componentId === componentId)
}

export function componentHasPhotoEvidenceForPhase(
  photos: InspectionPhotoEvidenceInput[],
  componentId: string,
  phase: InspectionPhotoPhase
): boolean {
  return photos.some(
    (photo) =>
      photo.componentId === componentId && (photo.phase ?? "BEFORE") === phase
  )
}

function photoHasEvidence(
  photo: InspectionPhotoInput & { hasLocalPhoto?: boolean }
): boolean {
  return photo.storageKey.length > 0 || photo.hasLocalPhoto === true
}

function getRequiredPhases(
  evidenceRequirements: InspectionEvidenceRequirements
): InspectionPhotoPhase[] {
  const requiredPhases: InspectionPhotoPhase[] = []

  if (evidenceRequirements.requireBeforePhoto) {
    requiredPhases.push("BEFORE")
  }

  if (evidenceRequirements.requireAfterPhoto) {
    requiredPhases.push("AFTER")
  }

  return requiredPhases
}

export function getMissingRequiredPhotoPhase(input: {
  photos: InspectionPhotoEvidenceInput[]
  componentId: string
  evidenceRequirements: InspectionEvidenceRequirements
}): InspectionPhotoPhase | null {
  for (const phase of getRequiredPhases(input.evidenceRequirements)) {
    if (
      !componentHasPhotoEvidenceForPhase(input.photos, input.componentId, phase)
    ) {
      return phase
    }
  }

  return null
}

export function shouldClearInspectionEvidence(
  currentScore: number,
  newScore: number
): boolean {
  if (!scoreRequiresEvidence(currentScore)) {
    return false
  }

  if (scoreRequiresEvidence(newScore)) {
    return false
  }

  return true
}

export function getInspectionSectionLock(input: {
  items: InspectionItemInput[]
  photos: InspectionPhotoEvidenceInput[]
  requiredComponentIds: string[]
  evidenceRequirements?: InspectionEvidenceRequirements
}): string | null {
  const evidenceRequirements =
    input.evidenceRequirements ?? DEFAULT_INSPECTION_EVIDENCE_REQUIREMENTS
  const itemsByComponentId = new Map(
    input.items.map((item) => [item.componentId, item])
  )

  for (const componentId of input.requiredComponentIds) {
    const item = itemsByComponentId.get(componentId)

    if (!item || isUnsetInspectionScore(item.score)) {
      continue
    }

    if (!scoreRequiresEvidence(item.score)) {
      continue
    }

    const missingPhase = getMissingRequiredPhotoPhase({
      photos: input.photos,
      componentId,
      evidenceRequirements,
    })

    if (missingPhase) {
      return componentId
    }
  }

  return null
}

export function validateInspectionSubmission(input: {
  items: InspectionItemInput[]
  photos: Array<InspectionPhotoInput & { hasLocalPhoto?: boolean }>
  requiredComponentIds: string[]
  evidenceRequirements?: InspectionEvidenceRequirements
}): InspectionValidationIssue[] {
  const evidenceRequirements =
    input.evidenceRequirements ?? DEFAULT_INSPECTION_EVIDENCE_REQUIREMENTS
  const issues: InspectionValidationIssue[] = []
  const itemsByComponentId = new Map(
    input.items.map((item) => [item.componentId, item])
  )
  const photosByComponentId = new Map<
    string,
    Array<InspectionPhotoInput & { hasLocalPhoto?: boolean }>
  >()

  for (const photo of input.photos) {
    const existing = photosByComponentId.get(photo.componentId) ?? []
    existing.push(photo)
    photosByComponentId.set(photo.componentId, existing)
  }

  for (const componentId of input.requiredComponentIds) {
    const item = itemsByComponentId.get(componentId)

    if (!item) {
      issues.push({
        componentId,
        message: "Every component needs a score before submit",
      })
      continue
    }

    if (isUnsetInspectionScore(item.score)) {
      issues.push({
        componentId,
        message: "Select a score for every component",
      })
      continue
    }

    if (!scoreRequiresEvidence(item.score)) {
      continue
    }

    const notes = item.damageNotes?.trim() ?? ""
    const photos = photosByComponentId.get(componentId) ?? []

    for (const phase of getRequiredPhases(evidenceRequirements)) {
      const phaseLabel = phase === "BEFORE" ? "Before" : "After"
      const article = phase === "AFTER" ? "an" : "a"
      const hasPhaseEvidence = photos.some(
        (photo) =>
          (photo.phase ?? "BEFORE") === phase && photoHasEvidence(photo)
      )

      if (!hasPhaseEvidence) {
        issues.push({
          componentId,
          message: `Score 1 or 2 requires ${article} ${phaseLabel} photo`,
        })
      }
    }

    if (notes.length === 0) {
      issues.push({
        componentId,
        message: "Score 1 or 2 requires damage notes",
      })
    }
  }

  return issues
}

export function formatMissingPhotoPhaseLabel(
  phase: InspectionPhotoPhase
): string {
  return phase === "BEFORE" ? "Before" : "After"
}
