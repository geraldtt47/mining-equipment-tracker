import { ChevronDown } from "lucide-react"

import type { SyncStatusSnapshot } from "@/hooks/use-sync-status.ts"
import type { PendingCrudRow } from "@/lib/powersync/sync-queue.ts"
import { Badge } from "@repo/ui/components/badge"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@repo/ui/components/collapsible"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table"
import { cn } from "@repo/ui/lib/utils"

type SyncDiagnosticsPanelProps = {
  status: SyncStatusSnapshot
  rawRows: PendingCrudRow[]
}

function formatTimestamp(value: Date | null): string {
  if (!value) {
    return "Not synced yet"
  }

  return value.toLocaleString()
}

function formatError(error: Error | undefined): string {
  if (!error) {
    return "None"
  }

  return error.message
}

export function SyncDiagnosticsPanel({ status, rawRows }: SyncDiagnosticsPanelProps) {
  return (
    <Collapsible className="rounded-lg border">
      <CollapsibleTrigger
        className={cn(
          "flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-medium",
          "hover:bg-muted/40"
        )}
      >
        <span>Sync Diagnostics (Admin)</span>
        <ChevronDown className="size-4 shrink-0 transition-transform [[data-state=open]_&]:rotate-180" />
      </CollapsibleTrigger>
      <CollapsibleContent className="border-t px-4 py-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <DiagnosticTile label="Endpoint" value={status.endpoint ?? "Unknown"} />
          <DiagnosticTile label="Connected" value={status.connected ? "Yes" : "No"} />
          <DiagnosticTile label="Uploading" value={status.uploading ? "Yes" : "No"} />
          <DiagnosticTile label="Downloading" value={status.downloading ? "Yes" : "No"} />
          <DiagnosticTile label="Last Synced" value={formatTimestamp(status.lastSyncedAt)} />
          <DiagnosticTile label="Upload Error" value={formatError(status.uploadError)} />
          <DiagnosticTile label="Download Error" value={formatError(status.downloadError)} />
          <DiagnosticTile label="Queue Size" value={String(status.pendingCount)} />
        </div>

        {rawRows.length > 0 ? (
          <div className="mt-4">
            <p className="mb-2 text-sm font-medium">Raw Upload Queue</p>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Op</TableHead>
                  <TableHead>Table</TableHead>
                  <TableHead>Record</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rawRows.map((row) => (
                  <TableRow key={row.clientId}>
                    <TableCell className="font-mono text-xs">{row.clientId}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{row.operation}</Badge>
                    </TableCell>
                    <TableCell>{row.table}</TableCell>
                    <TableCell className="font-mono text-xs">{row.recordId}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <p className="text-muted-foreground mt-4 text-sm">No rows in ps_crud.</p>
        )}
      </CollapsibleContent>
    </Collapsible>
  )
}

function DiagnosticTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border bg-muted/20 px-3 py-2">
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className="text-sm font-medium break-all">{value}</p>
    </div>
  )
}
