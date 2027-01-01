import { describe, expect, test, beforeEach, afterEach, vi } from "vitest"
import { renderHook, act } from "@testing-library/react"

import {
  clearDeferredInstallPrompt,
  type BeforeInstallPromptEvent,
} from "@/lib/pwa/install-prompt-capture.ts"
import { usePwaInstall } from "./use-pwa-install"

function createBeforeInstallPromptEvent(): BeforeInstallPromptEvent {
  const event = new Event("beforeinstallprompt") as BeforeInstallPromptEvent
  event.prompt = vi.fn().mockResolvedValue(undefined)
  event.userChoice = Promise.resolve({ outcome: "dismissed" })
  return event
}

describe("usePwaInstall", () => {
  const originalMatchMedia = window.matchMedia

  beforeEach(() => {
    sessionStorage.clear()
    clearDeferredInstallPrompt()
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: () => ({
        matches: false,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      }),
    })
  })

  afterEach(() => {
    clearDeferredInstallPrompt()
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: originalMatchMedia,
    })
  })

  test("starts without install prompt until beforeinstallprompt fires", () => {
    const { result } = renderHook(() => usePwaInstall())

    expect(result.current.canInstall).toBe(false)
    expect(result.current.isInstalled).toBe(false)
    expect(result.current.isDismissed).toBe(false)
  })

  test("can install when beforeinstallprompt fired before hook mount", () => {
    const installEvent = createBeforeInstallPromptEvent()
    window.dispatchEvent(installEvent)

    const { result } = renderHook(() => usePwaInstall())

    expect(result.current.canInstall).toBe(true)
  })

  test("dismiss persists for the browser session", () => {
    const { result } = renderHook(() => usePwaInstall())

    act(() => {
      result.current.dismiss()
    })

    expect(sessionStorage.getItem("conmon-pwa-install-dismissed")).toBe("true")
    expect(result.current.isDismissed).toBe(true)
  })
})
