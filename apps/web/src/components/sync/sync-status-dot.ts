type SyncConnectionState = "synced" | "syncing" | "offline"

export type SyncStatusDotState =
  | "synced"
  | "syncing"
  | "unavailable"
  | "offline"
  | "error"

export function deriveSyncStatusDotState(input: {
  isOnline: boolean
  connectionState: SyncConnectionState
  isReady: boolean
  uploadError?: Error
  downloadError?: Error
}): SyncStatusDotState {
  if (input.uploadError || input.downloadError) {
    return "error"
  }

  if (!input.isOnline) {
    return "offline"
  }

  if (!input.isReady || input.connectionState === "offline") {
    return "unavailable"
  }

  if (input.connectionState === "syncing") {
    return "syncing"
  }

  return "synced"
}

const badgeDotStyles: Record<SyncStatusDotState, string> = {
  synced: "bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.65)]",
  syncing: "bg-amber-500 shadow-[0_0_6px_rgba(245,158,11,0.65)] animate-pulse",
  unavailable: "bg-destructive shadow-[0_0_6px_rgba(239,68,68,0.55)]",
  offline: "bg-muted-foreground/60",
  error: "bg-destructive shadow-[0_0_6px_rgba(239,68,68,0.55)]",
}

const lampDotStyles: Record<SyncStatusDotState, string> = {
  synced: "bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.55)]",
  syncing: "bg-amber-500 shadow-[0_0_12px_rgba(245,158,11,0.55)] animate-pulse",
  unavailable: "bg-destructive shadow-[0_0_12px_rgba(239,68,68,0.5)]",
  offline: "bg-muted-foreground/50",
  error: "bg-destructive shadow-[0_0_12px_rgba(239,68,68,0.5)]",
}

export function syncStatusDotClass(
  state: SyncStatusDotState,
  size: "badge" | "lamp" = "badge"
): string {
  return size === "lamp" ? lampDotStyles[state] : badgeDotStyles[state]
}
