import { CalendarDays, UserRound } from "lucide-react"
import { useState } from "react"
import { LinkButton } from "@/components/link-button.tsx"

import { Badge } from "@repo/ui/components/badge"
import { Button } from "@repo/ui/components/button"
import { Card, CardContent } from "@repo/ui/components/card"
import { cn } from "@repo/ui/lib/utils"
import { useStorageObjectUrl } from "@/hooks/use-storage-object-url.ts"
import {
  cellTypeLabels,
  type FlotationCellDto,
} from "@repo/domain-hierarchy/schemas"
import {
  getConditionLabel,
  getInspectionScoreCssProperties,
} from "@repo/domain-inspections/services"

const DEFAULT_CELL_IMAGE_SRC =
  "/images/flotation-cells/standard-flotation-cell.jpg"

export type CellPersonnelSummary = {
  name: string
  imageUrl?: string | null
}

type CellCardProps = {
  siteId: string
  cell: FlotationCellDto
  onEdit?: (cell: FlotationCellDto) => void
  lastInspectionDate?: string | null
  worstScore?: number | null
  criticalComponentCount?: number
  manager?: CellPersonnelSummary | null
  artisan?: CellPersonnelSummary | null
}

function formatInspectionDate(lastInspectionDate?: string | null): string {
  if (!lastInspectionDate) {
    return "Not recorded"
  }

  return new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(lastInspectionDate))
}

function PersonnelChip({
  label,
  person,
}: {
  label: string
  person: CellPersonnelSummary
}) {
  const [failedImage, setFailedImage] = useState(false)
  const presignedImageUrl = useStorageObjectUrl(person.imageUrl)
  const showImage = Boolean(presignedImageUrl) && !failedImage

  return (
    <div className="flex min-w-0 items-center gap-2">
      <div className="relative size-8 shrink-0 overflow-hidden rounded-full border border-border/60 bg-muted">
        {showImage ? (
          <img
            alt=""
            className="size-full object-cover"
            onError={() => {
              setFailedImage(true)
            }}
            src={presignedImageUrl ?? undefined}
          />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground">
            <UserRound aria-hidden className="size-4" />
          </div>
        )}
      </div>
      <div className="min-w-0">
        <p className="text-[0.6rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          {label}
        </p>
        <p className="truncate text-xs font-medium">{person.name}</p>
      </div>
    </div>
  )
}

export function CellCard({
  siteId,
  cell,
  onEdit,
  lastInspectionDate,
  worstScore,
  criticalComponentCount = 0,
  manager,
  artisan,
}: CellCardProps) {
  const remoteImageKey = `${cell.id}:${cell.imageUrl ?? ""}`
  const [failedImageKey, setFailedImageKey] = useState<string | null>(null)
  const presignedCellImageUrl = useStorageObjectUrl(cell.imageUrl)
  const imageAlt = `Flotation cell ${cell.cellNumber} — ${cellTypeLabels[cell.cellType]}`
  const shouldUseRemoteImage =
    Boolean(presignedCellImageUrl) && failedImageKey !== remoteImageKey
  const imageSrc = shouldUseRemoteImage
    ? presignedCellImageUrl!
    : DEFAULT_CELL_IMAGE_SRC
  const inspectionLabel = formatInspectionDate(lastInspectionDate)
  const hasConditionScore = worstScore != null
  const showPersonnel = manager != null || artisan != null
  const scoreStyle = hasConditionScore
    ? getInspectionScoreCssProperties(worstScore)
    : null

  return (
    <Card
      className={cn(
        "overflow-hidden transition-shadow [--card-spacing:0] hover:shadow-md",
        hasConditionScore && "ring-foreground/15"
      )}
    >
      {scoreStyle ? (
        <div
          aria-hidden
          className="h-1"
          style={{ backgroundColor: scoreStyle.backgroundColor }}
        />
      ) : null}

      <CardContent className="p-0">
        <div className="flex min-h-[10.5rem]">
          <div className="relative w-28 shrink-0 border-r border-border/60 bg-muted sm:w-32">
            <img
              alt={imageAlt}
              className="size-full object-cover"
              loading="lazy"
              onError={() => {
                setFailedImageKey(remoteImageKey)
              }}
              src={imageSrc}
            />
            <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/25 via-transparent to-transparent" />
          </div>

          <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 p-4">
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 space-y-1">
                  <p className="text-[0.65rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                    {cellTypeLabels[cell.cellType]}
                  </p>
                  <h3 className="truncate font-mono text-lg leading-none font-semibold tracking-tight">
                    {cell.cellNumber}
                  </h3>
                </div>
                {scoreStyle ? (
                  <Badge
                    className="shrink-0 border-transparent px-2 py-0.5 text-[0.65rem] font-medium"
                    style={scoreStyle}
                    variant="outline"
                  >
                    {getConditionLabel(worstScore as number)}
                  </Badge>
                ) : null}
              </div>

              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <CalendarDays aria-hidden className="size-3.5 shrink-0" />
                <span>
                  Last Inspection:{" "}
                  <span className="text-foreground">{inspectionLabel}</span>
                </span>
              </div>

              {criticalComponentCount > 0 ? (
                <p className="text-xs">
                  <span className="font-medium text-orange-600 dark:text-orange-400">
                    {criticalComponentCount} critical
                  </span>
                  <span className="text-muted-foreground">
                    {" "}
                    component scores (1–2)
                  </span>
                </p>
              ) : null}

              {showPersonnel ? (
                <div className="grid gap-2 border-t border-border/60 pt-2 sm:grid-cols-2">
                  {manager ? (
                    <PersonnelChip label="Manager" person={manager} />
                  ) : null}
                  {artisan ? (
                    <PersonnelChip label="Artisan" person={artisan} />
                  ) : null}
                </div>
              ) : null}
            </div>

            <div className="flex items-center gap-2 border-t border-border/60 pt-3">
              {onEdit ? (
                <Button
                  className="min-h-11 flex-1"
                  onClick={() => {
                    onEdit(cell)
                  }}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  Edit
                </Button>
              ) : null}
              <LinkButton
                className="min-h-11 flex-1"
                size="sm"
                to={`/sites/${siteId}/cells/${cell.id}`}
              >
                View
              </LinkButton>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
