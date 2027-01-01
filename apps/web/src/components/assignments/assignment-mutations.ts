import { toast } from "@/lib/toast.ts"

import type { EnrichedAssignmentWorkItem } from "@/hooks/use-assignment-work-items.ts"
import { HeadlessApiError } from "@repo/shared/http"

export async function removeAssignment(
  workItem: EnrichedAssignmentWorkItem,
  deleteAssignment: (assignmentId: string) => Promise<void>
): Promise<void> {
  try {
    await deleteAssignment(workItem.assignmentId)
    toast.success("Assignment removed.")
  } catch (error) {
    const message =
      error instanceof HeadlessApiError
        ? error.message
        : "Could not remove assignment."
    toast.error(message)
    throw error
  }
}
