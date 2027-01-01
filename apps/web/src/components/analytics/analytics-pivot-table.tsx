import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table"
import type { SectionDto } from "@repo/domain-hierarchy/schemas"
import type { SectionPivotRow } from "@repo/domain-hierarchy/services"

type AnalyticsPivotTableProps = {
  sections: SectionDto[]
  rows: SectionPivotRow[]
}

export function AnalyticsPivotTable({
  sections,
  rows,
}: AnalyticsPivotTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Condition</TableHead>
          {sections.map((section) => (
            <TableHead key={section.id}>{section.name}</TableHead>
          ))}
          <TableHead>Grand Total</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.conditionKey}>
            <TableCell>{row.label}</TableCell>
            {sections.map((section) => (
              <TableCell key={section.id}>
                {row.sectionCounts[section.id] ?? 0}
              </TableCell>
            ))}
            <TableCell>{row.grandTotal}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
