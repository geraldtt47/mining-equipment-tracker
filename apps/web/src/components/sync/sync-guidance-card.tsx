import { Button } from "@repo/ui/components/button"
import { Card, CardContent, CardHeader, CardTitle } from "@repo/ui/components/card"

type SyncGuidanceCardProps = {
  pendingPhotoCount: number
  onRetryPhotoUploads?: () => void
  isRetrying?: boolean
}

export function SyncGuidanceCard({
  pendingPhotoCount,
  onRetryPhotoUploads,
  isRetrying = false,
}: SyncGuidanceCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Offline Sync Tips</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm">
        <p className="text-muted-foreground">
          Scores and notes sync through PowerSync. Photos upload separately to storage when you are
          back online.
        </p>
        <p className="text-muted-foreground">
          Wait for photo uploads to finish before submitting an inspection with damage scores.
        </p>
        {pendingPhotoCount > 0 ? (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p>
              {pendingPhotoCount} photo{pendingPhotoCount === 1 ? "" : "s"} waiting to upload.
            </p>
            {onRetryPhotoUploads ? (
              <Button
                className="min-h-11"
                disabled={isRetrying}
                onClick={onRetryPhotoUploads}
                size="sm"
                variant="outline"
              >
                {isRetrying ? "Retrying Uploads…" : "Retry Photo Uploads"}
              </Button>
            ) : null}
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
