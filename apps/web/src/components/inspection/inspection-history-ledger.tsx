import { Link } from "react-router-dom"

import { InspectionHistoryRowActions } from "@/components/inspection/inspection-history-row-actions.tsx"
import { InspectionStatusBadge } from "@/components/inspection/inspection-status-badge.tsx"
import { ScoreCell } from "@/components/inspection/score-cell.tsx"
import type { EnrichedArtisanHistoryRow } from "@/lib/inspections/enrich-artisan-history.ts"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table"

type InspectionHistoryLedgerProps = {
  rows: EnrichedArtisanHistoryRow[]
  userId: string
}

function formatInspectionDate(inspectionDate: string): string {
  return new Date(inspectionDate).toLocaleString()
}

export function InspectionHistoryLedger({ rows, userId }: InspectionHistoryLedgerProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Date</TableHead>
          <TableHead>Cell No.</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Site / Section</TableHead>
          <TableHead>Worst score</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.inspection.id}>
            <TableCell className="whitespace-nowrap">
              {formatInspectionDate(row.inspection.inspection_date)}
            </TableCell>
            <TableCell>
              {row.siteId ? (
                <Link
                  className="font-mono text-sm underline-offset-4 hover:underline"
                  to={`/sites/${row.siteId}/cells/${row.inspection.cell_id}`}
                >
                  {row.cellNumber}
                </Link>
              ) : (
                <span className="font-mono text-sm">{row.cellNumber}</span>
              )}
            </TableCell>
            <TableCell>
              <InspectionStatusBadge status={row.inspection.status} />
            </TableCell>
            <TableCell className="text-muted-foreground text-sm">
              {row.siteName} · {row.sectionName}
            </TableCell>
            <TableCell>
              {row.inspection.status === "SUBMITTED" ? (
                <ScoreCell score={row.worstScore} />
              ) : (
                <span className="text-muted-foreground text-sm">—</span>
              )}
            </TableCell>
            <TableCell>
              <InspectionHistoryRowActions row={row} userId={userId} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
