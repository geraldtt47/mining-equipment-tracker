import { useMemo, useState } from "react"

import type { PendingCrudRow } from "@/lib/powersync/sync-queue.ts"
import type { PendingPhotoUpload } from "@/lib/powersync/photo-sync.ts"
import type { SyncStatusSnapshot } from "@/hooks/use-sync-status.ts"
import {
  DEFAULT_SYNC_QUEUE_FILTERS,
  filterSyncQueueRows,
  type SyncQueueFilters,
} from "@/lib/powersync/filter-sync-queue.ts"
import { Card, CardContent, CardHeader, CardTitle } from "@repo/ui/components/card"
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

import { SyncGuidanceCard } from "../sync-guidance-card.tsx"
import { SyncOperationBadge } from "../sync-operation-badge.tsx"
import { SyncQueueFiltersBar } from "../sync-queue-filters.tsx"
import { SyncQueueTable } from "../sync-queue-table.tsx"
import { SyncSignalLamp } from "../sync-signal-lamp.tsx"
import { Button } from "@repo/ui/components/button"

type SyncLayoutProps = {
  status: SyncStatusSnapshot
  pendingRows: PendingCrudRow[]
  pendingPhotoRows?: PendingPhotoUpload[]
  onRetryPhotoUploads?: () => void
  isRetryingPhotos?: boolean
  onResetLocalData?: () => void
  isResettingLocalData?: boolean
  onSyncQueueNow?: () => void
  isSyncingQueue?: boolean
}

export function SyncLayout({
  status,
  pendingRows,
  pendingPhotoRows = [],
  onRetryPhotoUploads,
  isRetryingPhotos = false,
  onResetLocalData,
  isResettingLocalData = false,
  onSyncQueueNow,
  isSyncingQueue = false,
}: SyncLayoutProps) {
  const [filters, setFilters] = useState<SyncQueueFilters>(DEFAULT_SYNC_QUEUE_FILTERS)

  const filteredRows = useMemo(
    () => filterSyncQueueRows(pendingRows, filters),
    [filters, pendingRows]
  )

  const isFiltered =
    filters.searchTerm.trim().length > 0 ||
    filters.operationFilter !== "ALL" ||
    filters.tableFilter !== "ALL"

  const totalPending = status.pendingCount + status.pendingPhotoCount

  const statCards = [
    {
      title: "Connection",
      value: status.isOnline ? "Online" : "Offline",
      hint: status.connected ? "PowerSync connected" : "Waiting for PowerSync",
    },
    {
      title: "Pending Changes",
      value: String(totalPending),
      hint:
        totalPending === 0
          ? "Upload queue is empty"
          : `${status.pendingCount} data + ${status.pendingPhotoCount} photo(s)`,
    },
    {
      title: "Last Synced",
      value: status.lastSyncedAt ? status.lastSyncedAt.toLocaleTimeString() : "—",
      hint: status.lastSyncedAt
        ? status.lastSyncedAt.toLocaleDateString()
        : "Initial sync not complete",
    },
    {
      title: "Upload State",
      value: status.uploading ? "Uploading" : status.downloading ? "Downloading" : "Idle",
      hint: status.uploadError ? status.uploadError.message : "No upload errors",
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <SyncSignalLamp
        pendingCount={totalPending}
        statusDotState={status.statusDotState}
        statusLabel={status.statusLabel}
      />

      <SyncGuidanceCard
        isRetrying={isRetryingPhotos}
        onRetryPhotoUploads={onRetryPhotoUploads}
        pendingPhotoCount={status.pendingPhotoCount}
      />

      {onResetLocalData || onSyncQueueNow ? (
        <div className="rounded-lg border p-4">
          <h2 className="text-sm font-medium">Local Sync Tools</h2>
          <p className="text-muted-foreground mt-1 text-sm">
            Upload queued inspection changes now, or clear stale offline data after a local
            database reset.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {onSyncQueueNow ? (
              <Button
                disabled={isSyncingQueue || totalPending === 0}
                onClick={onSyncQueueNow}
                type="button"
                variant="default"
              >
                {isSyncingQueue ? "Uploading…" : "Upload Queue Now"}
              </Button>
            ) : null}
            {onResetLocalData ? (
              <Button
                disabled={isResettingLocalData}
                onClick={onResetLocalData}
                type="button"
                variant="outline"
              >
                {isResettingLocalData ? "Clearing…" : "Clear Local Offline Data"}
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((statCard) => (
          <Card key={statCard.title}>
            <CardHeader>
              <CardTitle className="text-sm font-medium">{statCard.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold">{statCard.value}</p>
              <p className="text-muted-foreground text-sm">{statCard.hint}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {totalPending === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>All Changes Uploaded</EmptyTitle>
            <EmptyDescription>
              Inspection drafts and photos on this device match the server.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : null}

      <div className="flex flex-col gap-3">
        <div>
          <h2 className="text-lg font-medium">Upload Queue</h2>
          <p className="text-muted-foreground text-sm">
            Local changes waiting to reach the server.
          </p>
        </div>

        <SyncQueueFiltersBar
          filters={filters}
          onOperationChange={(operationFilter) => {
            setFilters((current) => ({ ...current, operationFilter }))
          }}
          onSearchChange={(searchTerm) => {
            setFilters((current) => ({ ...current, searchTerm }))
          }}
          onTableChange={(tableFilter) => {
            setFilters((current) => ({ ...current, tableFilter }))
          }}
        />

        <SyncQueueTable
          hasAnyRows={pendingRows.length > 0}
          isFiltered={isFiltered}
          rows={filteredRows}
        />
      </div>

      {pendingPhotoRows.length > 0 ? (
        <div className="flex flex-col gap-3">
          <div>
            <h2 className="text-lg font-medium">Pending Photo Uploads</h2>
            <p className="text-muted-foreground text-sm">
              Photo bytes stay on this device until MinIO confirms receipt.
            </p>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Operation</TableHead>
                <TableHead>Cell No.</TableHead>
                <TableHead>Summary</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pendingPhotoRows.map((photoRow) => (
                <TableRow key={photoRow.photoId}>
                  <TableCell>
                    <SyncOperationBadge operation="PHOTO" />
                  </TableCell>
                  <TableCell>{photoRow.cellNumber ?? photoRow.cellId ?? "Unknown Cell"}</TableCell>
                  <TableCell>Upload photo evidence to storage</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : null}
    </div>
  )
}
