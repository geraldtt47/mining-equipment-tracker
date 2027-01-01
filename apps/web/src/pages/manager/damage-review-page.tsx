import { useMemo, useState } from "react"

import { ScoreCell } from "@/components/inspection/score-cell.tsx"

import { Button } from "@repo/ui/components/button"
import { Card, CardContent } from "@repo/ui/components/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select"
import { CardGridSkeleton } from "@/components/skeletons/card-grid-skeleton.tsx"
import { useSiteAnalytics } from "@/lib/analytics/use-site-analytics.ts"
import { useMediaViewMutation } from "@repo/domain-inspections/api"
import { getConditionLabel } from "@repo/domain-inspections/services"

type DamageQueueItem = {
  photoId: string
  inspectionId: string
  cellNumber: string
  componentName: string
  score: number
  notes: string
  beforeKey: string
  afterKey: string | null
}

const ALL_SCORES = "ALL"

export function ManagerDamageReviewPage() {
  const { cells, components, inspections, items, photos, isPending } =
    useSiteAnalytics()
  const mediaView = useMediaViewMutation()
  const [scoreFilter, setScoreFilter] = useState<string>(ALL_SCORES)
  const [imageUrls, setImageUrls] = useState<Record<string, string>>({})

  const queue = useMemo((): DamageQueueItem[] => {
    const cellById = new Map(cells.map((cell) => [cell.id, cell]))
    const componentById = new Map(
      components.map((component) => [component.id, component])
    )
    const inspectionById = new Map(
      inspections.map((inspection) => [inspection.id, inspection])
    )

    return photos.flatMap((photo) => {
      const item = items.find(
        (candidate) =>
          candidate.inspectionId === photo.inspection_id &&
          candidate.componentId === photo.component_id &&
          candidate.score <= 2
      )

      if (!item) {
        return []
      }

      const inspection = inspectionById.get(photo.inspection_id)
      const cell = inspection ? cellById.get(inspection.cellId) : undefined

      return [
        {
          photoId: photo.id,
          inspectionId: photo.inspection_id,
          cellNumber: cell?.cellNumber ?? inspection?.cellId ?? "",
          componentName:
            componentById.get(photo.component_id)?.name ?? photo.component_id,
          score: item.score,
          notes: item.damageNotes ?? "",
          beforeKey: photo.storage_key,
          afterKey: photo.thumbnail_key,
        },
      ]
    })
  }, [cells, components, inspections, items, photos])

  const filteredQueue = useMemo(() => {
    if (scoreFilter === ALL_SCORES) {
      return queue
    }

    const score = Number.parseInt(scoreFilter, 10)
    return queue.filter((item) => item.score === score)
  }, [queue, scoreFilter])

  async function loadImage(key: string): Promise<string | null> {
    if (imageUrls[key]) {
      return imageUrls[key]
    }

    const result = await mediaView.mutateAsync(key)
    setImageUrls((current) => ({ ...current, [key]: result.viewUrl }))
    return result.viewUrl
  }

  async function ensurePairLoaded(item: DamageQueueItem) {
    await loadImage(item.beforeKey)
    if (item.afterKey) {
      await loadImage(item.afterKey)
    }
  }

  if (isPending) {
    return <CardGridSkeleton count={4} />
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-medium">Damage Review</h1>
          <p className="text-muted-foreground">
            Before and after photos for components scored 1 or 2.
          </p>
        </div>
        <Select onValueChange={setScoreFilter} value={scoreFilter}>
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue placeholder="Filter by score" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_SCORES}>All Critical Scores</SelectItem>
            <SelectItem value="1">Score 1 only</SelectItem>
            <SelectItem value="2">Score 2 only</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filteredQueue.length === 0 ? (
        <Card>
          <CardContent className="p-6">
            <p className="text-muted-foreground">
              No critical photos in the selected site. Run{" "}
              <code className="text-foreground">bun run seed:mining-demo</code>{" "}
              to load demo inspection photos.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {filteredQueue.map((item) => {
            const beforeUrl = imageUrls[item.beforeKey]
            const afterUrl = item.afterKey ? imageUrls[item.afterKey] : null

            return (
              <Card key={item.photoId} className="overflow-hidden">
                <CardContent className="flex flex-col gap-4 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-lg font-semibold">
                        {item.cellNumber}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {item.componentName}
                      </p>
                    </div>
                    <ScoreCell score={item.score}>
                      {item.score} · {getConditionLabel(item.score)}
                    </ScoreCell>
                  </div>

                  {item.notes ? (
                    <p className="text-sm leading-relaxed">{item.notes}</p>
                  ) : null}

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-2">
                      <p className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                        Before
                      </p>
                      <div className="aspect-4/3 overflow-hidden rounded-md border border-border/60 bg-muted">
                        {beforeUrl ? (
                          <img
                            alt={`${item.componentName} before repair`}
                            className="size-full object-cover"
                            src={beforeUrl}
                          />
                        ) : (
                          <div className="flex size-full items-center justify-center p-4">
                            <Button
                              disabled={mediaView.isPending}
                              onClick={() => {
                                void ensurePairLoaded(item)
                              }}
                              size="sm"
                              type="button"
                              variant="outline"
                            >
                              Load before photo
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <p className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                        After
                      </p>
                      <div className="aspect-4/3 overflow-hidden rounded-md border border-border/60 bg-muted">
                        {afterUrl ? (
                          <img
                            alt={`${item.componentName} after repair`}
                            className="size-full object-cover"
                            src={afterUrl}
                          />
                        ) : item.afterKey ? (
                          <div className="flex size-full items-center justify-center p-4">
                            <Button
                              disabled={mediaView.isPending}
                              onClick={() => {
                                void ensurePairLoaded(item)
                              }}
                              size="sm"
                              type="button"
                              variant="outline"
                            >
                              Load after photo
                            </Button>
                          </div>
                        ) : (
                          <div className="flex size-full items-center justify-center p-4 text-sm text-muted-foreground">
                            No after photo uploaded
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
