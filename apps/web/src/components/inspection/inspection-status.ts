export function inspectionStatusBadgeClass(status: string): string | undefined {
  if (status === "SUBMITTED" || status === "FILED") {
    return "border-green-600/20 bg-green-500/10 text-green-700 dark:border-green-500/30 dark:bg-green-500/15 dark:text-green-400"
  }

  if (status === "DRAFT") {
    return "border-amber-600/20 bg-amber-500/10 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-400"
  }

  return undefined
}

export function formatInspectionStatusLabel(status: string): string {
  if (status === "DRAFT") {
    return "Draft"
  }

  if (status === "SUBMITTED") {
    return "Submitted"
  }

  if (status === "FILED") {
    return "Filed"
  }

  return status
}
