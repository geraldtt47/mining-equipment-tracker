import { useCallback, useEffect, useState, useSyncExternalStore } from "react"

import { toast } from "@/lib/toast.ts"
import {
  clearDeferredInstallPrompt,
  getDeferredInstallPrompt,
  subscribeInstallPrompt,
  type BeforeInstallPromptEvent,
} from "@/lib/pwa/install-prompt-capture.ts"

const DISMISS_STORAGE_KEY = "conmon-pwa-install-dismissed"

function isStandaloneDisplayMode(): boolean {
  if (typeof window === "undefined") {
    return false
  }

  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

function isIosSafari(): boolean {
  if (typeof navigator === "undefined") {
    return false
  }

  const userAgent = navigator.userAgent
  const isIos = /iphone|ipad|ipod/i.test(userAgent)
  const isSafari = /safari/i.test(userAgent) && !/crios|fxios/i.test(userAgent)
  return isIos && isSafari
}

function readDismissed(): boolean {
  try {
    return sessionStorage.getItem(DISMISS_STORAGE_KEY) === "true"
  } catch {
    return false
  }
}

export type PwaInstallState = {
  canInstall: boolean
  isInstalled: boolean
  isDismissed: boolean
  showIosHint: boolean
  promptInstall: () => Promise<void>
  dismiss: () => void
}

function subscribeInstalled(listener: () => void): () => void {
  const mediaQuery = window.matchMedia("(display-mode: standalone)")
  mediaQuery.addEventListener("change", listener)
  window.addEventListener("appinstalled", listener)
  return () => {
    mediaQuery.removeEventListener("change", listener)
    window.removeEventListener("appinstalled", listener)
  }
}

function getInstalledSnapshot(): boolean {
  return isStandaloneDisplayMode()
}

export function usePwaInstall(): PwaInstallState {
  const deferredPrompt = useSyncExternalStore(
    subscribeInstallPrompt,
    getDeferredInstallPrompt,
    () => null
  )
  const isInstalled = useSyncExternalStore(
    subscribeInstalled,
    getInstalledSnapshot,
    () => false
  )
  const [isDismissed, setIsDismissed] = useState(readDismissed)

  useEffect(() => {
    function handleAppInstalled() {
      clearDeferredInstallPrompt()
    }

    window.addEventListener("appinstalled", handleAppInstalled)
    return () => {
      window.removeEventListener("appinstalled", handleAppInstalled)
    }
  }, [])

  const promptInstall = useCallback(async () => {
    const promptEvent: BeforeInstallPromptEvent | null = getDeferredInstallPrompt()

    if (!promptEvent) {
      toast("Install not available yet", {
        description:
          "Use your browser menu and choose Install app, or try again after interacting with the page.",
      })
      return
    }

    await promptEvent.prompt()
    const choice = await promptEvent.userChoice

    if (choice.outcome === "accepted") {
      clearDeferredInstallPrompt()
    } else {
      clearDeferredInstallPrompt()
    }
  }, [])

  const dismiss = useCallback(() => {
    setIsDismissed(true)
    try {
      sessionStorage.setItem(DISMISS_STORAGE_KEY, "true")
    } catch {
      // Ignore storage failures.
    }
  }, [])

  const showIosHint = isIosSafari() && !isInstalled && !isDismissed
  const canInstall = deferredPrompt !== null && !isInstalled && !isDismissed

  return {
    canInstall,
    isInstalled,
    isDismissed,
    showIosHint,
    promptInstall,
    dismiss,
  }
}
