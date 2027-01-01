import { Link } from "react-router-dom"

import type { PendingCrudRow } from "@/lib/powersync/sync-queue.ts"
import { SyncOperationBadge } from "@/components/sync/sync-operation-badge.tsx"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@repo/ui/components/empty"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table"

type SyncQueueTableProps = {
  rows: PendingCrudRow[]
  hasAnyRows: boolean
  isFiltered: boolean
}

function formatRowTime(timestamp: string | null): string {
  if (!timestamp) {
    return "—"
  }

  return new Date(timestamp).toLocaleString()
}

export function SyncQueueTable({ rows, hasAnyRows, isFiltered }: SyncQueueTableProps) {
  if (!hasAnyRows) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>Upload Queue Is Empty</EmptyTitle>
          <EmptyDescription>
            New inspection work will appear here when it is waiting to sync.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  if (rows.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>No Matching Changes</EmptyTitle>
          <EmptyDescription>
            {isFiltered
              ? "Try a different search term or filter."
              : "Nothing in the upload queue matches your filters."}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Operation</TableHead>
          <TableHead>Cell No.</TableHead>
          <TableHead>Summary</TableHead>
          <TableHead>Time</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.clientId}>
            <TableCell>
              <SyncOperationBadge operation={row.operation} />
            </TableCell>
            <TableCell>
              {row.linkHref ? (
                <Link className="underline" to={row.linkHref}>
                  {row.label}
                </Link>
              ) : (
                row.label
              )}
            </TableCell>
            <TableCell>{row.summary}</TableCell>
            <TableCell className="text-muted-foreground text-sm">
              {formatRowTime(row.timestamp)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
