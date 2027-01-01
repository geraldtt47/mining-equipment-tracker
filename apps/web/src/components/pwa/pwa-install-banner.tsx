import { Download, X } from "lucide-react"
import { Button } from "@repo/ui/components/button"

import { usePwaInstall } from "@/hooks/use-pwa-install.ts"
import { PwaIosInstallHint } from "./pwa-ios-install-hint.tsx"

type PwaInstallBannerProps = {
  showForArtisan?: boolean
}

export function PwaInstallBanner({ showForArtisan = true }: PwaInstallBannerProps) {
  const { canInstall, isDismissed, showIosHint, promptInstall, dismiss } = usePwaInstall()

  if (!showForArtisan) {
    return null
  }

  if (showIosHint) {
    return <PwaIosInstallHint onDismiss={dismiss} />
  }

  if (!canInstall || isDismissed) {
    return null
  }

  return (
    <div
      className="border-primary/30 bg-primary/5 flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between"
      role="status"
    >
      <div className="flex items-start gap-3">
        <Download aria-hidden className="text-primary mt-0.5 size-5 shrink-0" />
        <div>
          <p className="font-medium">Install ConMon for offline use</p>
          <p className="text-muted-foreground text-sm">
            Add the app to your home screen for faster access and offline inspections.
          </p>
        </div>
      </div>
      <div className="flex shrink-0 gap-2">
        <Button className="min-h-11" onClick={() => void promptInstall()} size="sm">
          Install
        </Button>
        <Button className="min-h-11" onClick={dismiss} size="sm" variant="ghost">
          <X className="size-4" />
          Dismiss
        </Button>
      </div>
    </div>
  )
}
