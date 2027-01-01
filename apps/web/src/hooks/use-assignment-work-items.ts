import { useEffect, useMemo, useState } from "react"

import { authClient } from "@/lib/auth-client.ts"
import { getSessionAppRole } from "@/lib/session-app-role.ts"
import type { UnassignedCellEntry } from "@/components/assignments/assignment-layout-types.ts"
import {
  useLocalAssignments,
  useLocalHierarchy,
  useLocalSites,
} from "@/hooks/use-local-hierarchy.ts"
import {
  resolveAssignmentCells,
  type AssignmentWorkItem,
} from "@repo/domain-assignments/services"
import type {
  FlotationCellDto,
  SectionDto,
} from "@repo/domain-hierarchy/schemas"
import { buildHeatMapCells } from "@repo/domain-hierarchy/services"
import { useUsersQuery } from "@repo/domain-users/api"
import type { OrgUserDto } from "@repo/domain-users/schemas"
import { apiRequest } from "@repo/shared/http"

export type EnrichedAssignmentWorkItem = AssignmentWorkItem & {
  artisanName: string
  artisanEmail: string
}

export type AssignmentStatusFilter = "all" | "assigned" | "unassigned"

export type AssignmentWorkItemFilters = {
  siteId?: string
  sectionId?: string
  artisanId?: string
  search?: string
  assignmentStatus?: AssignmentStatusFilter
}

export type UseAssignmentWorkItemsOptions = {
  mode: "artisan" | "manager"
  filters?: AssignmentWorkItemFilters
  /** Preview only: simulate a specific artisan when mode is artisan. */
  previewUserId?: string
}

async function fetchSiteHeatMap(
  siteId: string,
  cells: FlotationCellDto[]
): Promise<
  Map<string, { worstScore: number | null; lastInspectionDate: string | null }>
> {
  if (cells.length === 0) {
    return new Map()
  }

  try {
    const payload = await apiRequest<{
      inspections: Array<{
        id: string
        cell_id: string
        artisan_id: string
        inspection_date: string
        status: string
      }>
      items: Array<{
        inspection_id: string
        component_id: string
        score: number
      }>
    }>(`/api/sites/${siteId}/analytics`)

    const heatMapCells = buildHeatMapCells({
      cells: cells.map((cell) => ({
        id: cell.id,
        sectionId: cell.sectionId,
        cellNumber: cell.cellNumber,
      })),
      inspections: payload.inspections.map((inspection) => ({
        id: inspection.id,
        cellId: inspection.cell_id,
        artisanId: inspection.artisan_id,
        inspectionDate: inspection.inspection_date,
        status: inspection.status as "DRAFT" | "SUBMITTED",
      })),
      items: payload.items.map((item) => ({
        inspectionId: item.inspection_id,
        componentId: item.component_id,
        score: item.score,
        damageNotes: null,
      })),
    })

    return new Map(
      heatMapCells.map((cell) => [
        cell.cellId,
        {
          worstScore: cell.worstScore,
          lastInspectionDate: cell.lastInspectionDate,
        },
      ])
    )
  } catch {
    return new Map()
  }
}

function enrichWorkItems(
  workItems: AssignmentWorkItem[],
  usersById: Map<string, OrgUserDto>
): EnrichedAssignmentWorkItem[] {
  return workItems.map((workItem) => {
    const artisan = usersById.get(workItem.userId)

    return {
      ...workItem,
      artisanName: artisan?.name ?? workItem.userId,
      artisanEmail: artisan?.email ?? "",
    }
  })
}

function filterWorkItems(
  workItems: EnrichedAssignmentWorkItem[],
  filters: AssignmentWorkItemFilters
): EnrichedAssignmentWorkItem[] {
  const searchTerm = filters.search?.trim().toLowerCase()

  return workItems.filter((workItem) => {
    if (filters.siteId && workItem.siteId !== filters.siteId) {
      return false
    }

    if (filters.sectionId && workItem.sectionId !== filters.sectionId) {
      return false
    }

    if (filters.artisanId && workItem.userId !== filters.artisanId) {
      return false
    }

    if (!searchTerm) {
      return true
    }

    const haystack = [
      workItem.siteName,
      workItem.sectionName,
      workItem.cellNumber,
      workItem.artisanName,
      workItem.artisanEmail,
    ]
      .join(" ")
      .toLowerCase()

    return haystack.includes(searchTerm)
  })
}

export function filterUnassignedCells(
  unassignedCells: UnassignedCellEntry[],
  filters: AssignmentWorkItemFilters
): UnassignedCellEntry[] {
  const searchTerm = filters.search?.trim().toLowerCase()

  return unassignedCells.filter((entry) => {
    if (filters.siteId && entry.siteId !== filters.siteId) {
      return false
    }

    if (filters.sectionId && entry.sectionId !== filters.sectionId) {
      return false
    }

    if (!searchTerm) {
      return true
    }

    const haystack = [entry.siteName, entry.sectionName, entry.cell.cellNumber]
      .join(" ")
      .toLowerCase()

    return haystack.includes(searchTerm)
  })
}

export function useAssignmentWorkItems(options: UseAssignmentWorkItemsOptions) {
  const { data: session } = authClient.useSession()
  const appRole = getSessionAppRole(session?.user)
  const artisanUserId =
    options.mode === "artisan"
      ? (options.previewUserId ?? session?.user?.id)
      : undefined

  const siteIdFilter = options.filters?.siteId
  const { sites, isPending: sitesPending } = useLocalSites()
  const { assignments, isPending: assignmentsPending } = useLocalAssignments(
    artisanUserId ?? session?.user?.id,
    {
      mode: options.mode,
      siteId: siteIdFilter,
    }
  )
  const {
    sections,
    cells,
    isReady: hierarchyReady,
  } = useLocalHierarchy(siteIdFilter)
  const { data: users = [], isPending: usersPending } = useUsersQuery(
    options.mode === "manager" || appRole === "ADMIN" || appRole === "MANAGER"
  )

  const relevantSiteIds = useMemo(() => {
    const siteIds = new Set(assignments.map((assignment) => assignment.siteId))

    if (options.mode === "manager" && siteIdFilter) {
      return [siteIdFilter]
    }

    return [...siteIds]
  }, [assignments, siteIdFilter, options.mode])

  const relevantSiteIdsKey = useMemo(
    () => relevantSiteIds.join(","),
    [relevantSiteIds]
  )

  const cellsKey = useMemo(
    () => cells.map((cell) => cell.id).join(","),
    [cells]
  )

  const sectionsKey = useMemo(
    () => sections.map((section) => section.id).join(","),
    [sections]
  )

  const [heatMapByCellId, setHeatMapByCellId] = useState<
    Map<
      string,
      { worstScore: number | null; lastInspectionDate: string | null }
    >
  >(new Map())
  const [heatMapPending, setHeatMapPending] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function loadHeatMaps() {
      if (relevantSiteIds.length === 0) {
        if (!cancelled) {
          setHeatMapPending(false)
          setHeatMapByCellId((current) =>
            current.size === 0 ? current : new Map()
          )
        }
        return
      }

      setHeatMapPending(true)

      const heatMapEntries = await Promise.all(
        relevantSiteIds.map(async (siteId) => {
          const siteCells = siteIdFilter
            ? cells
            : cells.filter((cell) => {
                const section = sections.find(
                  (candidate) => candidate.id === cell.sectionId
                )
                return section?.siteId === siteId
              })

          return fetchSiteHeatMap(siteId, siteCells)
        })
      )

      if (cancelled) {
        return
      }

      const nextHeatMap = new Map<
        string,
        { worstScore: number | null; lastInspectionDate: string | null }
      >()

      for (const siteHeatMap of heatMapEntries) {
        for (const [cellId, entry] of siteHeatMap) {
          nextHeatMap.set(cellId, entry)
        }
      }

      setHeatMapByCellId((current) => {
        if (
          current.size === nextHeatMap.size &&
          [...current.entries()].every(([cellId, entry]) => {
            const nextEntry = nextHeatMap.get(cellId)
            return (
              nextEntry?.worstScore === entry.worstScore &&
              nextEntry?.lastInspectionDate === entry.lastInspectionDate
            )
          })
        ) {
          return current
        }

        return nextHeatMap
      })
      setHeatMapPending(false)
    }

    void loadHeatMaps()

    return () => {
      cancelled = true
    }
  }, [cellsKey, relevantSiteIdsKey, sectionsKey, siteIdFilter])

  const usersById = useMemo(
    () => new Map(users.map((user) => [user.id, user])),
    [users]
  )

  const allWorkItems = useMemo(() => {
    const resolved = resolveAssignmentCells({
      assignments,
      sites,
      sections,
      cells,
      heatMapByCellId,
      options: {
        expandSiteAssignments: options.mode === "manager",
        userId: artisanUserId,
      },
    })

    return enrichWorkItems(resolved, usersById)
  }, [
    assignments,
    artisanUserId,
    cells,
    heatMapByCellId,
    options.mode,
    sections,
    sites,
    usersById,
  ])

  const workItems = useMemo(() => {
    return filterWorkItems(allWorkItems, options.filters ?? {})
  }, [allWorkItems, options.filters])

  const artisans = useMemo(
    () => users.filter((user) => user.appRole === "ARTISAN"),
    [users]
  )

  const unassignedCells = useMemo(() => {
    if (options.mode !== "manager") {
      return []
    }

    const assignedCellIds = new Set(
      allWorkItems.map((workItem) => workItem.cellId)
    )

    const rawUnassignedCells = cells
      .filter((cell) => !assignedCellIds.has(cell.id))
      .map((cell) => {
        const section = sections.find(
          (candidate: SectionDto) => candidate.id === cell.sectionId
        )
        const site = sites.find((candidate) => candidate.id === section?.siteId)

        return {
          cell,
          sectionName: section?.name ?? "",
          siteId: site?.id ?? "",
          siteName: site?.name ?? "",
          sectionId: section?.id ?? "",
        }
      })

    return filterUnassignedCells(rawUnassignedCells, options.filters ?? {})
  }, [allWorkItems, cells, options.filters, options.mode, sections, sites])

  const hierarchyPending = !hierarchyReady && relevantSiteIds.length > 0
  const isPending =
    assignmentsPending ||
    sitesPending ||
    hierarchyPending ||
    heatMapPending ||
    (options.mode === "manager" && usersPending)

  return {
    workItems,
    unassignedCells,
    sites,
    sections,
    cells,
    artisans,
    users,
    isPending,
  }
}
