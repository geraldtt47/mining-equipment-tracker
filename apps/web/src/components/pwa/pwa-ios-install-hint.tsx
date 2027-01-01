import { Share, X } from "lucide-react"
import { Button } from "@repo/ui/components/button"

type PwaIosInstallHintProps = {
  onDismiss: () => void
}

export function PwaIosInstallHint({ onDismiss }: PwaIosInstallHintProps) {
  return (
    <div
      className="border-primary/30 bg-primary/5 flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between"
      role="status"
    >
      <div className="flex items-start gap-3">
        <Share aria-hidden className="text-primary mt-0.5 size-5 shrink-0" />
        <div>
          <p className="font-medium">Install ConMon on this iPad</p>
          <p className="text-muted-foreground text-sm">
            Tap Share, then &quot;Add to Home Screen&quot; for offline field work.
          </p>
        </div>
      </div>
      <div className="flex shrink-0 gap-2">
        <Button className="min-h-11" onClick={onDismiss} size="sm" variant="ghost">
          <X className="size-4" />
          Dismiss
        </Button>
      </div>
    </div>
  )
}
