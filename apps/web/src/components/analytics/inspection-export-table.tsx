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

export type InspectionExportRow = {
  inspectionId: string
  inspectionDate: string
  sectionName: string
  cellNumber: string
  scoresByComponentId: Record<string, number | null>
}

type InspectionExportTableProps = {
  components: ComponentTemplateDto[]
  rows: InspectionExportRow[]
}

export function InspectionExportTable({
  components,
  rows,
}: InspectionExportTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Date</TableHead>
          <TableHead>Section</TableHead>
          <TableHead>Cell No.</TableHead>
          {components.map((component) => (
            <TableHead key={component.id}>{component.name}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.inspectionId}>
            <TableCell>{row.inspectionDate.slice(0, 10)}</TableCell>
            <TableCell>{row.sectionName}</TableCell>
            <TableCell>{row.cellNumber}</TableCell>
            {components.map((component) => (
              <TableCell key={component.id}>
                <ScoreCell score={row.scoresByComponentId[component.id]} />
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
