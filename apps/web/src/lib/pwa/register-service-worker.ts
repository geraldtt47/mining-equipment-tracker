import { toast } from "@/lib/toast.ts"
import { registerSW } from "virtual:pwa-register"

const OFFLINE_READY_STORAGE_KEY = "conmon-pwa-offline-ready-toast"

function hasShownOfflineReadyToast(): boolean {
  try {
    return sessionStorage.getItem(OFFLINE_READY_STORAGE_KEY) === "true"
  } catch {
    return false
  }
}

function markOfflineReadyToastShown(): void {
  try {
    sessionStorage.setItem(OFFLINE_READY_STORAGE_KEY, "true")
  } catch {
    // Ignore storage failures.
  }
}

export function registerConmonServiceWorker(): void {
  registerSW({
    onNeedRefresh() {
      toast("Update available", {
        description: "A new version of ConMon is ready.",
        action: {
          label: "Reload",
          onClick: () => {
            window.location.reload()
          },
        },
        duration: Number.POSITIVE_INFINITY,
      })
    },
    onOfflineReady() {
      if (hasShownOfflineReadyToast()) {
        return
      }

      markOfflineReadyToastShown()
      toast.success("Ready for offline use", {
        description: "ConMon can keep working when connectivity drops.",
      })
    },
  })
}
