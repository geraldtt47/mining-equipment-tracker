import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import {
  Archive,
  Eye,
  Pencil,
  Plus,
  RotateCcw,
  Settings,
  Trash2,
} from "lucide-react"

import { Badge } from "@repo/ui/components/badge"
import { Button } from "@repo/ui/components/button"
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
import { SiteCrudDialogs } from "@/components/sites/site-crud-dialogs.tsx"
import { TablePageSkeleton } from "@/components/skeletons/table-page-skeleton.tsx"
import { useSiteCrudDialogs } from "@/hooks/use-site-crud-dialogs.ts"
import {
  getSessionAppRole,
  getSessionCanCreateSites,
} from "@/lib/session-app-role.ts"
import { setStoredSiteId } from "@/lib/selected-site.ts"
import { authClient } from "@/lib/auth-client.ts"
import { useSitesRegistryQuery } from "@repo/domain-hierarchy/api"
import type { SitesRegistryStatus } from "@repo/domain-hierarchy/schemas"
import { canCreateSite, canDeleteSite } from "@repo/domain-users/services"

const statusFilterOptions: SitesRegistryStatus[] = ["active", "all", "archived"]

const statusFilterLabels: Record<SitesRegistryStatus, string> = {
  active: "Active",
  all: "All",
  archived: "Archived",
}

export function AdminMiningSitesPage() {
  const { data: session } = authClient.useSession()
  const appRole = getSessionAppRole(session?.user)
  const isAdmin = appRole === "ADMIN"
  const canAddSite = canCreateSite(
    appRole,
    getSessionCanCreateSites(session?.user)
  )
  const canManageSitesFully = canDeleteSite(appRole)
  const siteCrud = useSiteCrudDialogs()

  const [searchInput, setSearchInput] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [statusFilter, setStatusFilter] =
    useState<SitesRegistryStatus>("active")
  const [page, setPage] = useState(1)
  const pageSize = 20

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim())
      setPage(1)
    }, 300)

    return () => {
      window.clearTimeout(timeoutId)
    }
  }, [searchInput])

  const { data, isPending, isError } = useSitesRegistryQuery({
    search: debouncedSearch || undefined,
    status: statusFilter,
    page,
    pageSize,
  })

  const sites = data?.sites ?? []
  const pagination = data?.pagination

  function handleViewSite(siteId: string) {
    setStoredSiteId(siteId)
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-medium">Mining Sites Setup</h1>
          <p className="text-muted-foreground">
            {isAdmin
              ? "Add mining sites and configure sections, flotation cells, and components."
              : "Configure mining sites assigned to you — sections, cells, and components."}
          </p>
        </div>
        {canAddSite ? (
          <Button className="min-h-11" onClick={siteCrud.openAddDialog}>
            <Plus className="size-4" />
            Add Mining Site
          </Button>
        ) : null}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Input
          aria-label="Search mining sites"
          className="sm:max-w-sm"
          placeholder="Search by name or slug…"
          value={searchInput}
          onChange={(event) => {
            setSearchInput(event.target.value)
          }}
        />
        <Select
          value={statusFilter}
          onValueChange={(value) => {
            setStatusFilter(value as SitesRegistryStatus)
            setPage(1)
          }}
        >
          <SelectTrigger aria-label="Filter by status" className="sm:w-48">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            {statusFilterOptions.map((statusOption) => (
              <SelectItem key={statusOption} value={statusOption}>
                {statusFilterLabels[statusOption]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isPending ? (
        <TablePageSkeleton columnCount={6} rowCount={6} />
      ) : isError ? (
        <p className="text-muted-foreground">Could not load mining sites.</p>
      ) : sites.length === 0 ? (
        <p className="text-muted-foreground">
          {debouncedSearch || statusFilter !== "active"
            ? "No mining sites match the current filters."
            : isAdmin
              ? "No mining sites yet. Add one to get started."
              : "You are not assigned to any mining sites yet."}
        </p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Slug</TableHead>
                  <TableHead className="text-right">Sections</TableHead>
                  <TableHead className="text-right">Cells</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sites.map((site) => {
                  const isArchived = site.archivedAt !== null

                  return (
                    <TableRow key={site.id}>
                      <TableCell className="font-medium">{site.name}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {site.slug}
                      </TableCell>
                      <TableCell className="text-right">
                        {site.sectionCount}
                      </TableCell>
                      <TableCell className="text-right">
                        {site.cellCount}
                      </TableCell>
                      <TableCell>
                        {isArchived ? (
                          <Badge variant="secondary">Archived</Badge>
                        ) : (
                          <Badge
                            className="border-green-600/20 bg-green-500/10 text-green-700 dark:border-green-500/30 dark:bg-green-500/15 dark:text-green-400"
                            variant="outline"
                          >
                            Active
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1">
                          <Button
                            aria-label={`Configure ${site.name}`}
                            className="min-h-11 min-w-11"
                            size="icon"
                            variant="ghost"
                            asChild
                          >
                            <Link to={`/admin/mining-sites/${site.id}`}>
                              <Settings className="size-4" />
                            </Link>
                          </Button>
                          <Button
                            aria-label={`View operations for ${site.name}`}
                            className="min-h-11 min-w-11"
                            size="icon"
                            variant="ghost"
                            asChild
                          >
                            <Link
                              to={`/sites/${site.id}`}
                              onClick={() => {
                                handleViewSite(site.id)
                              }}
                            >
                              <Eye className="size-4" />
                            </Link>
                          </Button>
                          <Button
                            aria-label={`Edit ${site.name}`}
                            className="min-h-11 min-w-11"
                            onClick={() => {
                              siteCrud.openEditDialog({
                                id: site.id,
                                name: site.name,
                              })
                            }}
                            size="icon"
                            variant="ghost"
                          >
                            <Pencil className="size-4" />
                          </Button>
                          {canManageSitesFully ? (
                            isArchived ? (
                              <Button
                                aria-label={`Restore ${site.name}`}
                                className="min-h-11 min-w-11"
                                onClick={() => {
                                  void siteCrud.handleRestoreSite(site.id)
                                }}
                                size="icon"
                                variant="ghost"
                              >
                                <RotateCcw className="size-4" />
                              </Button>
                            ) : (
                              <Button
                                aria-label={`Archive ${site.name}`}
                                className="min-h-11 min-w-11"
                                onClick={() => {
                                  siteCrud.openArchiveDialog({
                                    id: site.id,
                                    name: site.name,
                                  })
                                }}
                                size="icon"
                                variant="ghost"
                              >
                                <Archive className="size-4" />
                              </Button>
                            )
                          ) : null}
                          {canManageSitesFully ? (
                            <Button
                              aria-label={`Delete ${site.name}`}
                              className="min-h-11 min-w-11 text-destructive hover:text-destructive"
                              onClick={() => {
                                siteCrud.openDeleteDialog({
                                  id: site.id,
                                  name: site.name,
                                })
                              }}
                              size="icon"
                              variant="ghost"
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          ) : null}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>

          {pagination && pagination.totalPages > 1 ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">
                Page {pagination.page} of {pagination.totalPages} (
                {pagination.total} sites)
              </p>
              <div className="flex gap-2">
                <Button
                  className="min-h-11"
                  disabled={page <= 1}
                  onClick={() => setPage((currentPage) => currentPage - 1)}
                  variant="outline"
                >
                  Previous
                </Button>
                <Button
                  className="min-h-11"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((currentPage) => currentPage + 1)}
                  variant="outline"
                >
                  Next
                </Button>
              </div>
            </div>
          ) : null}
        </>
      )}

      <SiteCrudDialogs {...siteCrud} />
    </div>
  )
}
