import { Button } from "@repo/ui/components/button"

import { ScoreCell } from "@/components/inspection/score-cell.tsx"
import type { InspectionPhotoRow } from "@/lib/powersync/inspection-repo"
import {
  getConditionLabel,
  getInspectionScoreCssProperties,
} from "@repo/domain-inspections/services"

type InspectionComponentEvidenceCardProps = {
  componentName: string
  score: number
  damageNotes: string | null
  photos: InspectionPhotoRow[]
  imageUrls: Record<string, string>
  isLoadingImage: boolean
  onLoadPhotos: () => void
}

function groupPhotosByPhase(photos: InspectionPhotoRow[]) {
  const beforePhotos = photos.filter(
    (photo) =>
      photo.storage_key.length > 0 && (photo.phase ?? "BEFORE") === "BEFORE"
  )
  const afterPhotos = photos.filter(
    (photo) =>
      photo.storage_key.length > 0 && (photo.phase ?? "BEFORE") === "AFTER"
  )

  return { beforePhotos, afterPhotos }
}

function EvidencePhotoGrid(input: {
  componentName: string
  label: string
  photos: InspectionPhotoRow[]
  imageUrls: Record<string, string>
  isLoadingImage: boolean
  onLoadPhotos: () => void
}) {
  if (input.photos.length === 0) {
    return null
  }

  return (
    <div>
      <p className="mb-3 text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
        {input.label}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {input.photos.map((photo) => {
          const imageUrl = input.imageUrls[photo.storage_key]

          return (
            <div className="space-y-2" key={photo.id}>
              <div className="aspect-4/3 overflow-hidden rounded-md border border-border/60 bg-muted">
                {imageUrl ? (
                  <img
                    alt={`${input.componentName} ${input.label.toLowerCase()} evidence`}
                    className="size-full object-cover"
                    src={imageUrl}
                  />
                ) : (
                  <div className="flex size-full items-center justify-center p-4">
                    <Button
                      disabled={input.isLoadingImage}
                      onClick={input.onLoadPhotos}
                      size="sm"
                      type="button"
                      variant="outline"
                    >
                      Load photo
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function InspectionComponentEvidenceCard({
  componentName,
  score,
  damageNotes,
  photos,
  imageUrls,
  isLoadingImage,
  onLoadPhotos,
}: InspectionComponentEvidenceCardProps) {
  const scoreStyle = getInspectionScoreCssProperties(score)
  const { beforePhotos, afterPhotos } = groupPhotosByPhase(photos)
  const hasVisiblePhotos = beforePhotos.length > 0 || afterPhotos.length > 0

  return (
    <article
      className="overflow-hidden rounded-lg border border-border/60 bg-card"
      style={{
        borderLeftWidth: "4px",
        borderLeftColor: scoreStyle.backgroundColor,
      }}
    >
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="font-medium">{componentName}</h2>
          {damageNotes ? (
            <div className="mt-2">
              <p className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                Damage notes
              </p>
              <p className="mt-1 text-sm leading-relaxed">{damageNotes}</p>
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">
              No damage notes recorded.
            </p>
          )}
        </div>
        <ScoreCell className="shrink-0" score={score}>
          {score} · {getConditionLabel(score)}
        </ScoreCell>
      </div>

      {hasVisiblePhotos ? (
        <div className="flex flex-col gap-4 border-t border-border/60 p-4">
          <EvidencePhotoGrid
            componentName={componentName}
            imageUrls={imageUrls}
            isLoadingImage={isLoadingImage}
            label="Before"
            onLoadPhotos={onLoadPhotos}
            photos={beforePhotos}
          />
          <EvidencePhotoGrid
            componentName={componentName}
            imageUrls={imageUrls}
            isLoadingImage={isLoadingImage}
            label="After"
            onLoadPhotos={onLoadPhotos}
            photos={afterPhotos}
          />
        </div>
      ) : null}
    </article>
  )
}
