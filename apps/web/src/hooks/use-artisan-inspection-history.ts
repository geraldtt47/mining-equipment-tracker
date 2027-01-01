import { useMemo } from "react"
import { useQueries, useQuery } from "@tanstack/react-query"

import {
  buildEnrichedArtisanHistoryRow,
  computeWorstScoreForInspection,
  countArtisanHistoryByStatus,
  filterArtisanHistoryRows,
  type ArtisanHistoryFilters,
  type EnrichedArtisanHistoryRow,
} from "@/lib/inspections/enrich-artisan-history.ts"
import { authClient } from "@/lib/auth-client.ts"
import { usePowerSyncDb } from "@/lib/powersync/powersync-context"
import {
  fetchCellFromHttp,
  resolveLocalHierarchyContext,
  useLocalSites,
} from "@/hooks/use-local-hierarchy.ts"
import { listSectionsForSite } from "@/lib/powersync/hierarchy-repo"
import {
  getInspectionItems,
  listInspectionsForArtisan,
  type InspectionItemRow,
  type InspectionRow,
} from "@/lib/powersync/inspection-repo"
import type {
  FlotationCellDto,
  SectionDto,
  SiteDto,
} from "@repo/domain-hierarchy/schemas"
import { apiRequest } from "@repo/shared/http"

type ArtisanInspectionsHttpPayload = {
  inspections: InspectionRow[]
  items: InspectionItemRow[]
}

function buildItemsByInspectionId(
  items: InspectionItemRow[]
): Record<string, InspectionItemRow[]> {
  const itemsByInspectionId: Record<string, InspectionItemRow[]> = {}

  for (const item of items) {
    const existingItems = itemsByInspectionId[item.inspection_id] ?? []
    existingItems.push(item)
    itemsByInspectionId[item.inspection_id] = existingItems
  }

  return itemsByInspectionId
}

export function useArtisanInspectionHistory(filters: ArtisanHistoryFilters) {
  const { data: session } = authClient.useSession()
  const powerSync = usePowerSyncDb()
  const userId = session?.user?.id ?? ""
  const { sites } = useLocalSites()

  const localInspectionsQuery = useQuery({
    queryKey: ["artisan-inspections", userId, "local"],
    enabled: Boolean(powerSync && userId),
    queryFn: async () => {
      if (!powerSync || !userId) {
        return [] as InspectionRow[]
      }

      return listInspectionsForArtisan(powerSync, userId)
    },
  })

  const shouldUseHttpInspections = Boolean(
    userId &&
    (!powerSync ||
      (localInspectionsQuery.isSuccess &&
        (localInspectionsQuery.data?.length ?? 0) === 0))
  )

  const httpInspectionsQuery = useQuery({
    queryKey: ["artisan-inspections", userId, "http"],
    enabled: shouldUseHttpInspections,
    queryFn: async () =>
      apiRequest<ArtisanInspectionsHttpPayload>("/api/inspections/mine"),
  })

  const usingHttpInspections =
    shouldUseHttpInspections && httpInspectionsQuery.isSuccess

  const inspections = useMemo(
    () =>
      usingHttpInspections
        ? (httpInspectionsQuery.data?.inspections ?? [])
        : (localInspectionsQuery.data ?? []),
    [
      httpInspectionsQuery.data?.inspections,
      localInspectionsQuery.data,
      usingHttpInspections,
    ]
  )

  const submittedInspectionIds = useMemo(
    () =>
      inspections
        .filter((inspection) => inspection.status === "SUBMITTED")
        .map((inspection) => inspection.id)
        .sort(),
    [inspections]
  )

  const localItemsQuery = useQuery({
    queryKey: [
      "artisan-inspection-items",
      submittedInspectionIds.join(","),
      "local",
    ],
    enabled: Boolean(
      powerSync && submittedInspectionIds.length > 0 && !usingHttpInspections
    ),
    queryFn: async () => {
      if (!powerSync) {
        return {}
      }

      const entries = await Promise.all(
        submittedInspectionIds.map(async (inspectionId) => {
          const items = await getInspectionItems(powerSync, inspectionId)
          return [inspectionId, items] as const
        })
      )

      const itemsByInspectionId: Record<string, InspectionItemRow[]> = {}
      for (const [inspectionId, items] of entries) {
        itemsByInspectionId[inspectionId] = items
      }

      return itemsByInspectionId
    },
  })

  const itemsByInspectionId = useMemo(() => {
    if (usingHttpInspections) {
      return buildItemsByInspectionId(httpInspectionsQuery.data?.items ?? [])
    }

    return localItemsQuery.data ?? {}
  }, [
    httpInspectionsQuery.data?.items,
    localItemsQuery.data,
    usingHttpInspections,
  ])

  const uniqueCellIds = useMemo(
    () =>
      [...new Set(inspections.map((inspection) => inspection.cell_id))].sort(),
    [inspections]
  )

  const cellQueries = useQueries({
    queries: uniqueCellIds.map((cellId) => ({
      queryKey: ["cells", cellId, powerSync ? "local" : "http"],
      enabled: Boolean(cellId),
      queryFn: async () => {
        if (powerSync) {
          const localContext = await resolveLocalHierarchyContext({
            powerSync,
            cellId,
          })
          if (localContext.cell) {
            return localContext.cell
          }
        }

        return fetchCellFromHttp(cellId)
      },
    })),
  })

  const sectionQueries = useQueries({
    queries: sites.map((site) => ({
      queryKey: ["sites", site.id, "sections", powerSync ? "local" : "http"],
      enabled: Boolean(site.id),
      queryFn: async () => {
        if (powerSync) {
          const localSections = await listSectionsForSite(powerSync, site.id)
          if (localSections.length > 0) {
            return localSections
          }
        }

        const payload = await apiRequest<{ sections: SectionDto[] }>(
          `/api/sites/${site.id}/sections`
        )
        return payload.sections
      },
    })),
  })

  const cellsById = useMemo(() => {
    const map = new Map<string, FlotationCellDto>()
    for (const query of cellQueries) {
      if (query.data) {
        map.set(query.data.id, query.data)
      }
    }
    return map
  }, [cellQueries])

  const sectionsById = useMemo(() => {
    const map = new Map<string, SectionDto>()
    for (const query of sectionQueries) {
      for (const section of query.data ?? []) {
        map.set(section.id, section)
      }
    }
    return map
  }, [sectionQueries])

  const sitesById = useMemo(() => {
    const map = new Map<string, SiteDto>()
    for (const site of sites) {
      map.set(site.id, site)
    }
    return map
  }, [sites])

  const enrichedRows = useMemo((): EnrichedArtisanHistoryRow[] => {
    return inspections.map((inspection) => {
      const cell = cellsById.get(inspection.cell_id)
      const section = cell ? sectionsById.get(cell.sectionId) : undefined
      const site = section ? sitesById.get(section.siteId) : undefined
      const items = itemsByInspectionId[inspection.id] ?? []

      return buildEnrichedArtisanHistoryRow({
        inspection,
        cell,
        section,
        site,
        worstScore: computeWorstScoreForInspection(inspection, items),
      })
    })
  }, [cellsById, inspections, itemsByInspectionId, sectionsById, sitesById])

  const filteredRows = useMemo(
    () => filterArtisanHistoryRows(enrichedRows, filters),
    [enrichedRows, filters]
  )

  const { draftCount, submittedCount } = useMemo(
    () => countArtisanHistoryByStatus(enrichedRows),
    [enrichedRows]
  )

  const cellsPending = cellQueries.some((query) => query.isPending)
  const sectionsPending = sectionQueries.some((query) => query.isPending)

  const inspectionsLoading =
    Boolean(userId) &&
    ((powerSync && localInspectionsQuery.isPending) ||
      (shouldUseHttpInspections && httpInspectionsQuery.isPending))
  const itemsLoading =
    submittedInspectionIds.length > 0 &&
    !usingHttpInspections &&
    localItemsQuery.isPending
  const hierarchyLoading =
    inspections.length > 0 &&
    (cellsPending || (sites.length > 0 && sectionsPending))

  const isPending = inspectionsLoading || itemsLoading || hierarchyLoading

  return {
    userId,
    rows: filteredRows,
    allRows: enrichedRows,
    draftCount,
    submittedCount,
    isPending,
    isEmpty: !isPending && filteredRows.length === 0,
  }
}
