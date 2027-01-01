export type SyncQueueOperation = "PUT" | "PATCH" | "DELETE" | "PHOTO"

export function formatSyncOperationLabel(operation: string): string {
  return operation.toUpperCase()
}

export function syncOperationBadgeClass(operation: string): string | undefined {
  switch (operation.toUpperCase()) {
    case "PUT":
      return "border-emerald-600/20 bg-emerald-500/10 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-400"
    case "PATCH":
      return "border-sky-600/20 bg-sky-500/10 text-sky-800 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-400"
    case "DELETE":
      return "border-destructive/30 bg-destructive/10 text-destructive dark:border-destructive/40 dark:bg-destructive/20"
    case "PHOTO":
      return "border-violet-600/20 bg-violet-500/10 text-violet-800 dark:border-violet-500/30 dark:bg-violet-500/15 dark:text-violet-400"
    default:
      return undefined
  }
}
