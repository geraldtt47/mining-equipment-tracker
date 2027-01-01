import { ScoreCell } from "@/components/inspection/score-cell.tsx"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table"
import type { ComponentTemplateDto } from "@repo/domain-hierarchy/schemas"

type InspectionScoreGridProps = {
  components: ComponentTemplateDto[]
  scoresByComponentId: Record<string, number | null>
}

export function InspectionScoreGrid({
  components,
  scoresByComponentId,
}: InspectionScoreGridProps) {
  return (
    <div className="overflow-x-auto rounded-md border border-border/60">
      <Table>
        <TableHeader>
          <TableRow>
            {components.map((component) => (
              <TableHead className="text-center text-xs" key={component.id}>
                {component.name}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            {components.map((component) => (
              <TableCell className="text-center" key={component.id}>
                <ScoreCell score={scoresByComponentId[component.id]} />
              </TableCell>
            ))}
          </TableRow>
        </TableBody>
      </Table>
    </div>
  )
}
