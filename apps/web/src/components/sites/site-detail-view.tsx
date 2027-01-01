import { useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { Info } from "lucide-react"
import { toast } from "@/lib/toast.ts"

import { Button } from "@repo/ui/components/button"
import {
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@repo/ui/components/breadcrumb"
import { LinkButton } from "@/components/link-button.tsx"
import { PageBackBreadcrumbs } from "@/components/layout/page-back-breadcrumbs.tsx"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@repo/ui/components/empty"
import { Input } from "@repo/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@repo/ui/components/tabs"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@repo/ui/components/tooltip"
import { AddSectionDialog } from "@/components/sites/add-section-dialog.tsx"
import { CellCard } from "@/components/sites/cell-card.tsx"
import {
  CellFormDialog,
  type CellFormValues,
} from "@/components/sites/cell-form-dialog.tsx"
import { ComponentTemplatesPanel } from "@/components/sites/component-templates-panel.tsx"
import { SiteDetailSkeleton } from "@/components/skeletons/site-detail-skeleton.tsx"
import { getSessionAppRole } from "@/lib/session-app-role.ts"
import { authClient } from "@/lib/auth-client.ts"
import { useSiteAnalytics } from "@/lib/analytics/use-site-analytics.ts"
import { useAssignmentsQuery } from "@repo/domain-assignments/api"
import {
  useCellsQuery,
  useCreateCellMutation,
  useCreateSectionMutation,
  useSectionsQuery,
  useSiteQuery,
  useUpdateCellMutation,
} from "@repo/domain-hierarchy/api"
import {
  cellTypeLabels,
  type CellType,
  type FlotationCellDto,
} from "@repo/domain-hierarchy/schemas"
import { useUsersQuery } from "@repo/domain-users/api"
import { canMutateHierarchy } from "@repo/domain-users/services"
import { HeadlessApiError } from "@repo/shared/http"

const ALL_CELL_TYPES = "ALL"

export type SiteDetailMode = "operations" | "config"

type SiteDetailViewProps = {
  siteId: string
  mode: SiteDetailMode
}

export function SiteDetailView({ siteId, mode }: SiteDetailViewProps) {
  const { data: session } = authClient.useSession()
  const appRole = getSessionAppRole(session?.user)
  const canEdit = mode === "config" && canMutateHierarchy(appRole)
  const canOpenConfig = mode === "operations" && canMutateHierarchy(appRole)
  const { data: site, isPending: isSitePending } = useSiteQuery(siteId)
  const { data: sections = [] } = useSectionsQuery(siteId)
  const { data: users = [] } = useUsersQuery(
    canEdit || appRole === "ADMIN" || appRole === "MANAGER"
  )
  const { data: assignments = [] } = useAssignmentsQuery({ siteId })
  const [activeSectionId, setActiveSectionId] = useState<string | undefined>()
  const [search, setSearch] = useState("")
  const [cellTypeFilter, setCellTypeFilter] = useState<string>(ALL_CELL_TYPES)
  const [isAddSectionOpen, setIsAddSectionOpen] = useState(false)
  const [cellDialog, setCellDialog] = useState<{
    mode: "create" | "edit"
    cell?: FlotationCellDto
  } | null>(null)

  const selectedSectionId = activeSectionId ?? sections[0]?.id
  const cellType =
    cellTypeFilter === ALL_CELL_TYPES ? undefined : (cellTypeFilter as CellType)
  const { data: cells = [] } = useCellsQuery(siteId, selectedSectionId, {
    search: search.trim() || undefined,
    cellType,
  })
  const createSectionMutation = useCreateSectionMutation(siteId)
  const createCellMutation = useCreateCellMutation(
    siteId,
    selectedSectionId ?? ""
  )
  const updateCellMutation = useUpdateCellMutation(siteId)

  const artisans = users.filter((user) => user.appRole === "ARTISAN")
  const managers = users.filter((user) => user.appRole === "MANAGER")
  const { heatMapByCellId, items } = useSiteAnalytics()
  const canViewPersonnel = appRole === "ADMIN" || appRole === "MANAGER"

  const registryHref =
    mode === "config" ? "/admin/mining-sites" : "/operations/mining-sites"
  const registryLabel =
    mode === "config" ? "Mining Sites Setup" : "Mining Sites"

  const siteManager = useMemo(() => {
    if (!canViewPersonnel) {
      return null
    }

    const siteAssignment = assignments.find(
      (assignment) =>
        assignment.siteId === siteId &&
        assignment.sectionId == null &&
        assignment.cellId == null &&
        managers.some((manager) => manager.id === assignment.userId)
    )

    if (!siteAssignment) {
      return null
    }

    const manager = managers.find(
      (candidate) => candidate.id === siteAssignment.userId
    )
    if (!manager) {
      return null
    }

    return { name: manager.name, imageUrl: manager.image ?? null }
  }, [assignments, canViewPersonnel, managers, siteId])

  const cellPersonnelById = useMemo(() => {
    const lookup = new Map<
      string,
      { artisan: { name: string; imageUrl: string | null } | null }
    >()

    for (const cell of cells) {
      const cellAssignment = assignments.find(
        (assignment) =>
          assignment.cellId === cell.id && assignment.siteId === siteId
      )
      const sectionAssignment = assignments.find(
        (assignment) =>
          assignment.sectionId === cell.sectionId &&
          assignment.siteId === siteId &&
          assignment.cellId == null &&
          artisans.some((artisan) => artisan.id === assignment.userId)
      )
      const artisanId = cellAssignment?.userId ?? sectionAssignment?.userId
      const artisan = artisanId
        ? artisans.find((candidate) => candidate.id === artisanId)
        : undefined

      lookup.set(cell.id, {
        artisan: artisan
          ? { name: artisan.name, imageUrl: artisan.image ?? null }
          : null,
      })
    }

    return lookup
  }, [artisans, assignments, cells, siteId])

  const criticalCountByCellId = useMemo(() => {
    const lookup = new Map<string, number>()

    for (const cell of cells) {
      const heatMapCell = heatMapByCellId.get(cell.id)
      if (!heatMapCell?.inspectionId) {
        lookup.set(cell.id, 0)
        continue
      }

      const count = items.filter(
        (item) =>
          item.inspectionId === heatMapCell.inspectionId && item.score <= 2
      ).length

      lookup.set(cell.id, count)
    }

    return lookup
  }, [cells, heatMapByCellId, items])

  const editingArtisanIds = useMemo(() => {
    if (!cellDialog?.cell) {
      return []
    }

    return assignments
      .filter((assignment) => assignment.cellId === cellDialog.cell?.id)
      .map((assignment) => assignment.userId)
  }, [assignments, cellDialog])

  if (isSitePending || !site) {
    return <SiteDetailSkeleton />
  }

  async function handleCreateCell(values: CellFormValues) {
    try {
      await createCellMutation.mutateAsync({
        cellNumber: values.cellNumber,
        cellType: values.cellType,
        description: values.description || undefined,
        imageUrl: values.imageUrl || undefined,
        artisanIds: values.artisanIds,
      })
      toast.success("Flotation cell saved.")
      setCellDialog(null)
    } catch (error) {
      const message =
        error instanceof HeadlessApiError
          ? error.message
          : "Could not save cell"
      toast.error(message)
    }
  }

  async function handleUpdateCell(values: CellFormValues) {
    if (!cellDialog?.cell) {
      return
    }

    try {
      await updateCellMutation.mutateAsync({
        cellId: cellDialog.cell.id,
        values: {
          cellNumber: values.cellNumber,
          cellType: values.cellType,
          description: values.description,
          imageUrl: values.imageUrl,
          artisanIds: values.artisanIds,
        },
      })
      toast.success("Flotation cell updated.")
      setCellDialog(null)
    } catch (error) {
      const message =
        error instanceof HeadlessApiError
          ? error.message
          : "Could not update cell"
      toast.error(message)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageBackBreadcrumbs backTo={registryHref}>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link to={registryHref}>{registryLabel}</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{site.name}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </PageBackBreadcrumbs>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-medium">{site.name}</h1>
        <div className="flex flex-wrap gap-2">
          {mode === "config" ? (
            <LinkButton
              className="min-h-11"
              to={`/sites/${siteId}`}
              variant="outline"
            >
              View operations
            </LinkButton>
          ) : canOpenConfig ? (
            <LinkButton
              className="min-h-11"
              to={`/admin/mining-sites/${siteId}`}
              variant="outline"
            >
              Configure site
            </LinkButton>
          ) : null}
          {canEdit ? (
            <Button
              className="min-h-11"
              onClick={() => {
                setIsAddSectionOpen(true)
              }}
            >
              Add Section
            </Button>
          ) : null}
        </div>
      </div>

      {sections.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>No Sections Yet</EmptyTitle>
            <EmptyDescription>
              {canEdit
                ? "Add a plant section, then create flotation cells inside it."
                : "This site has no sections configured yet."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Tabs onValueChange={setActiveSectionId} value={selectedSectionId}>
          <TabsList className="h-auto max-w-full flex-wrap">
            {sections.map((section) => (
              <TabsTrigger key={section.id} value={section.id}>
                <span>{section.name}</span>
                {section.description ? (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="ml-1 inline-flex size-8 items-center justify-center">
                        <Info className="size-4" />
                        <span className="sr-only">Section Description</span>
                      </span>
                    </TooltipTrigger>
                    <TooltipContent>{section.description}</TooltipContent>
                  </Tooltip>
                ) : null}
              </TabsTrigger>
            ))}
          </TabsList>
          {sections.map((section) => (
            <TabsContent
              className="flex flex-col gap-4"
              key={section.id}
              value={section.id}
            >
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  onChange={(event) => {
                    setSearch(event.target.value)
                  }}
                  placeholder="Search Cells"
                  value={search}
                />
                <Select
                  onValueChange={setCellTypeFilter}
                  value={cellTypeFilter}
                >
                  <SelectTrigger className="w-full sm:w-56">
                    <SelectValue placeholder="Cell Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL_CELL_TYPES}>All Types</SelectItem>
                    {(Object.keys(cellTypeLabels) as CellType[]).map((type) => (
                      <SelectItem key={type} value={type}>
                        {cellTypeLabels[type]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {canEdit ? (
                  <Button
                    className="min-h-11"
                    onClick={() => {
                      setCellDialog({ mode: "create" })
                    }}
                  >
                    Add Flotation Cell
                  </Button>
                ) : null}
              </div>
              {cells.length === 0 ? (
                <p className="text-muted-foreground">
                  No flotation cells in this section.
                </p>
              ) : (
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {cells.map((cell) => (
                    <CellCard
                      artisan={cellPersonnelById.get(cell.id)?.artisan}
                      cell={cell}
                      criticalComponentCount={
                        criticalCountByCellId.get(cell.id) ?? 0
                      }
                      key={cell.id}
                      lastInspectionDate={
                        heatMapByCellId.get(cell.id)?.lastInspectionDate
                      }
                      manager={siteManager}
                      onEdit={
                        canEdit
                          ? (selectedCell) => {
                              setCellDialog({
                                mode: "edit",
                                cell: selectedCell,
                              })
                            }
                          : undefined
                      }
                      siteId={siteId}
                      worstScore={heatMapByCellId.get(cell.id)?.worstScore}
                    />
                  ))}
                </div>
              )}
            </TabsContent>
          ))}
        </Tabs>
      )}

      {canEdit ? <ComponentTemplatesPanel canEdit siteId={siteId} /> : null}

      {canEdit ? (
        <>
          <AddSectionDialog
            isSubmitting={createSectionMutation.isPending}
            onOpenChange={setIsAddSectionOpen}
            onSubmit={async (values) => {
              await createSectionMutation.mutateAsync(values)
              toast.success("Section added.")
            }}
            open={isAddSectionOpen}
          />

          <CellFormDialog
            key={cellDialog?.cell?.id ?? cellDialog?.mode ?? "closed"}
            artisans={artisans}
            defaultValues={{
              cellNumber: cellDialog?.cell?.cellNumber ?? "",
              cellType: cellDialog?.cell?.cellType ?? "STANDARD",
              description: cellDialog?.cell?.description ?? "",
              imageUrl: cellDialog?.cell?.imageUrl ?? "",
              artisanIds: editingArtisanIds,
            }}
            isSubmitting={
              createCellMutation.isPending || updateCellMutation.isPending
            }
            onOpenChange={(open) => {
              if (!open) {
                setCellDialog(null)
              }
            }}
            onSubmit={
              cellDialog?.mode === "edit" ? handleUpdateCell : handleCreateCell
            }
            open={cellDialog !== null}
            title={
              cellDialog?.mode === "edit"
                ? "Edit Flotation Cell"
                : "Add Flotation Cell"
            }
          />
        </>
      ) : null}
    </div>
  )
}
