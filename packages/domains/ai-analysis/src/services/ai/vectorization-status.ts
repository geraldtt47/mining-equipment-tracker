import type { VectorizationStatus } from "../../schemas/ai-settings"

const ALLOWED_TRANSITIONS: Record<VectorizationStatus, VectorizationStatus[]> =
  {
    IDLE: ["QUEUED"],
    QUEUED: ["PROCESSING", "IDLE"],
    PROCESSING: ["IDLE", "COMPLETED"],
    COMPLETED: ["IDLE"],
  }

export function canTransitionVectorizationStatus(
  from: VectorizationStatus,
  to: VectorizationStatus
): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to)
}

export function assertVectorizationTransition(
  from: VectorizationStatus,
  to: VectorizationStatus
): void {
  if (!canTransitionVectorizationStatus(from, to)) {
    throw new Error(`Invalid vectorization transition: ${from} → ${to}`)
  }
}

export function isVectorizationBusy(status: VectorizationStatus): boolean {
  return status === "QUEUED" || status === "PROCESSING"
}
