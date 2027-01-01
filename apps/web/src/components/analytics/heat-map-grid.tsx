import { Link } from "react-router-dom"

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@repo/ui/components/tabs"
import type { SectionDto } from "@repo/domain-hierarchy/schemas"
import type { HeatMapCell } from "@repo/domain-hierarchy/services"
import { getInspectionScoreCssProperties } from "@repo/domain-inspections/services"

type HeatMapGridProps = {
  siteId: string
  sections: SectionDto[]
  heatMapCells: HeatMapCell[]
}

export function HeatMapGrid({
  siteId,
  sections,
  heatMapCells,
}: HeatMapGridProps) {
  const firstSectionId = sections[0]?.id

  if (!firstSectionId) {
    return (
      <p className="text-muted-foreground">Add sections to see the heat map.</p>
    )
  }

  return (
    <Tabs defaultValue={firstSectionId}>
      <TabsList className="flex h-auto flex-wrap">
        {sections.map((section) => (
          <TabsTrigger key={section.id} value={section.id}>
            {section.name}
          </TabsTrigger>
        ))}
      </TabsList>
      {sections.map((section) => (
        <TabsContent key={section.id} value={section.id}>
          <div className="grid gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {heatMapCells
              .filter((cell) => cell.sectionId === section.id)
              .map((cell) => (
                <Link
                  className="min-h-16 rounded-md px-3 py-2 text-sm font-medium"
                  key={cell.cellId}
                  style={getInspectionScoreCssProperties(cell.worstScore)}
                  to={`/sites/${siteId}/cells/${cell.cellId}`}
                >
                  <div>{cell.cellNumber}</div>
                  <div className="text-xs opacity-80">
                    {cell.worstScore == null
                      ? "No Inspection"
                      : `Score ${cell.worstScore}`}
                  </div>
                </Link>
              ))}
          </div>
        </TabsContent>
      ))}
    </Tabs>
  )
}
