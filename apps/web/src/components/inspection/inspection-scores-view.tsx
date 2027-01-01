import { Badge } from "@repo/ui/components/badge"
import { Button } from "@repo/ui/components/button"
import { Card, CardContent } from "@repo/ui/components/card"

import { InspectionComponentEvidenceCard } from "@/components/inspection/inspection-component-evidence-card.tsx"
import { InspectionScoreGrid } from "@/components/inspection/inspection-score-grid.tsx"
import { ScoreLegend } from "@/components/analytics/score-legend.tsx"
import type {
  InspectionItemRow,
  InspectionPhotoRow,
} from "@/lib/powersync/inspection-repo"
import type { ComponentTemplateDto } from "@repo/domain-hierarchy/schemas"

type InspectionScoresViewProps = {
  cellNumber: string
  siteName: string
  sectionName: string
  artisanName: string
  inspectionDate: string
  status: string
  components: ComponentTemplateDto[]
  items: InspectionItemRow[]
  photos: InspectionPhotoRow[]
  imageUrls: Record<string, string>
  isLoadingImage: boolean
  isExporting: boolean
  onLoadPhotos: (storageKeys: string[]) => void
  onExportPdf: () => void
}

export function InspectionScoresView({
  cellNumber,
  siteName,
  sectionName,
  artisanName,
  inspectionDate,
  status,
  components,
  items,
  photos,
  imageUrls,
  isLoadingImage,
  isExporting,
  onLoadPhotos,
  onExportPdf,
}: InspectionScoresViewProps) {
  const scoresByComponentId = Object.fromEntries(
    items.map((item) => [item.component_id, item.score])
  ) as Record<string, number>

  const formattedDate = new Date(inspectionDate).toLocaleString()

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <p className="font-mono text-2xl font-semibold">{cellNumber}</p>
              <Badge variant="secondary">{status}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {formattedDate} · Artisan: {artisanName}
            </p>
            <p className="text-sm text-muted-foreground">
              Site: {siteName} · Section: {sectionName}
            </p>
          </div>
          <Button
            className="shrink-0"
            disabled={isExporting}
            onClick={onExportPdf}
            type="button"
            variant="outline"
          >
            {isExporting ? "Exporting…" : "Export PDF"}
          </Button>
        </CardContent>
      </Card>

      <ScoreLegend />

      <div className="space-y-2">
        <p className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Score summary
        </p>
        <InspectionScoreGrid
          components={components}
          scoresByComponentId={scoresByComponentId}
        />
      </div>

      <div className="space-y-3">
        <p className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Component evidence
        </p>
        {components.map((component) => {
          const item = items.find(
            (candidate) => candidate.component_id === component.id
          )
          const componentPhotos = photos.filter(
            (photo) => photo.component_id === component.id
          )
          const storageKeys = componentPhotos
            .map((photo) => photo.storage_key)
            .filter((storageKey) => storageKey.length > 0)

          return (
            <InspectionComponentEvidenceCard
              componentName={component.name}
              damageNotes={item?.damage_notes ?? null}
              imageUrls={imageUrls}
              isLoadingImage={isLoadingImage}
              key={component.id}
              onLoadPhotos={() => {
                onLoadPhotos(storageKeys)
              }}
              photos={componentPhotos}
              score={item?.score ?? 0}
            />
          )
        })}
      </div>
    </div>
  )
}
