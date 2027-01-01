import { useMemo, useState } from "react"

import { TablePageSkeleton } from "@/components/skeletons/table-page-skeleton.tsx"
import { getSessionAppRole } from "@/lib/session-app-role.ts"
import { authClient } from "@/lib/auth-client.ts"
import { Badge } from "@repo/ui/components/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/card"
import { Input } from "@repo/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table"
import { useAuditLogsQuery } from "@repo/domain-users/api"
import { auditActionSchema } from "@repo/domain-users/schemas"
import { AUDIT_ACTION_LABELS } from "@repo/domain-users/schemas"
import type { AuditAction, AuditLogDto } from "@repo/domain-users/schemas"
type SortColumn = "createdAt" | "actorName" | "action" | "resourceLabel"
type SortDirection = "asc" | "desc"

const auditActions = auditActionSchema.options

const managerHiddenAuditActions = new Set<AuditAction>([
  "AI_SETTINGS_CHANGED",
  "NOTIFICATION_SETTINGS_CHANGED",
])

function compareAuditLogs(
  left: AuditLogDto,
  right: AuditLogDto,
  sortColumn: SortColumn,
  sortDirection: SortDirection
): number {
  let comparison = 0

  switch (sortColumn) {
    case "createdAt":
      comparison =
        new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime()
      break
    case "actorName":
      comparison = left.actorName.localeCompare(right.actorName)
      break
    case "action":
      comparison = AUDIT_ACTION_LABELS[left.action].localeCompare(
        AUDIT_ACTION_LABELS[right.action]
      )
      break
    case "resourceLabel":
      comparison = (left.resourceLabel ?? "").localeCompare(
        right.resourceLabel ?? ""
      )
      break
  }

  return sortDirection === "asc" ? comparison : -comparison
}

function formatAuditResource(auditLog: AuditLogDto): string {
  if (auditLog.resourceLabel) {
    return auditLog.resourceLabel
  }

  if (auditLog.resourceId) {
    return `${auditLog.resourceType} · ${auditLog.resourceId.slice(0, 8)}`
  }

  return auditLog.resourceType
}

export function AdminAuditPage() {
  const { data: session } = authClient.useSession()
  const isAdmin = getSessionAppRole(session?.user) === "ADMIN"
  const [actionFilter, setActionFilter] = useState<AuditAction | "ALL">("ALL")
  const [searchTerm, setSearchTerm] = useState("")
  const [sortColumn, setSortColumn] = useState<SortColumn>("createdAt")
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc")

  const {
    data: auditLogs = [],
    isPending,
    isError,
  } = useAuditLogsQuery({
    action: actionFilter === "ALL" ? undefined : actionFilter,
    search: searchTerm.trim() || undefined,
  })

  const sortedAuditLogs = useMemo(
    () =>
      [...auditLogs].sort((left, right) =>
        compareAuditLogs(left, right, sortColumn, sortDirection)
      ),
    [auditLogs, sortColumn, sortDirection]
  )

  function toggleSort(column: SortColumn) {
    if (sortColumn === column) {
      setSortDirection((currentDirection) =>
        currentDirection === "asc" ? "desc" : "asc"
      )
      return
    }

    setSortColumn(column)
    setSortDirection(column === "createdAt" ? "desc" : "asc")
  }

  function sortIndicator(column: SortColumn): string {
    if (sortColumn !== column) {
      return ""
    }

    return sortDirection === "asc" ? " ↑" : " ↓"
  }

  const visibleAuditActions = useMemo(
    () =>
      isAdmin
        ? auditActions
        : auditActions.filter(
            (action) => !managerHiddenAuditActions.has(action)
          ),
    [isAdmin]
  )

  if (isPending) {
    return <TablePageSkeleton columnCount={5} rowCount={8} />
  }

  if (isError) {
    return (
      <p className="text-muted-foreground">
        Could not load audit logs. Check that the API is running and you are
        signed in.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-medium">Audit Logs</h1>
        <p className="text-muted-foreground">
          {isAdmin
            ? "Review organization admin actions, access changes, and plant activity."
            : "Review activity for artisans and sites on your assigned mining sites."}
        </p>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>
              {sortedAuditLogs.length} event
              {sortedAuditLogs.length === 1 ? "" : "s"} matching the current
              filters.
            </CardDescription>
          </div>
          <div className="flex w-full flex-col gap-3 sm:flex-row lg:max-w-xl">
            <Input
              aria-label="Search audit logs"
              onChange={(event) => {
                setSearchTerm(event.target.value)
              }}
              placeholder="Search actor, resource, or details"
              value={searchTerm}
            />
            <Select
              onValueChange={(value) => {
                if (value === "ALL") {
                  setActionFilter("ALL")
                  return
                }

                const parsedAction = auditActionSchema.safeParse(value)
                if (parsedAction.success) {
                  setActionFilter(parsedAction.data)
                }
              }}
              value={actionFilter}
            >
              <SelectTrigger aria-label="Filter by action" className="sm:w-56">
                <SelectValue placeholder="All Actions" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Actions</SelectItem>
                {visibleAuditActions.map((action) => (
                  <SelectItem key={action} value={action}>
                    {AUDIT_ACTION_LABELS[action]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {sortedAuditLogs.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No audit events yet. Run the mining demo seed to populate sample
              admin history.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table className="min-w-[640px]">
                <TableHeader>
                  <TableRow>
                    <TableHead>
                      <button
                        className="font-medium"
                        onClick={() => {
                          toggleSort("createdAt")
                        }}
                        type="button"
                      >
                        Time{sortIndicator("createdAt")}
                      </button>
                    </TableHead>
                    <TableHead>
                      <button
                        className="font-medium"
                        onClick={() => {
                          toggleSort("actorName")
                        }}
                        type="button"
                      >
                        Actor{sortIndicator("actorName")}
                      </button>
                    </TableHead>
                    <TableHead>
                      <button
                        className="font-medium"
                        onClick={() => {
                          toggleSort("action")
                        }}
                        type="button"
                      >
                        Action{sortIndicator("action")}
                      </button>
                    </TableHead>
                    <TableHead>
                      <button
                        className="font-medium"
                        onClick={() => {
                          toggleSort("resourceLabel")
                        }}
                        type="button"
                      >
                        Resource{sortIndicator("resourceLabel")}
                      </button>
                    </TableHead>
                    <TableHead>Details</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedAuditLogs.map((auditLog) => (
                    <TableRow key={auditLog.id}>
                      <TableCell className="whitespace-nowrap">
                        {new Date(auditLog.createdAt).toLocaleString()}
                      </TableCell>
                      <TableCell>{auditLog.actorName}</TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {AUDIT_ACTION_LABELS[auditLog.action]}
                        </Badge>
                      </TableCell>
                      <TableCell>{formatAuditResource(auditLog)}</TableCell>
                      <TableCell className="max-w-md text-sm text-muted-foreground">
                        {auditLog.details ?? "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
