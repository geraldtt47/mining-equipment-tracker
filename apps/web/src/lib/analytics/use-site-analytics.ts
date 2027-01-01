import { useEffect, useMemo, useState } from "react"

import { usePowerSyncDb } from "@/lib/powersync/powersync-context"
import type {
  InspectionItemRow,
  InspectionPhotoRow,
  InspectionRow,
} from "@/lib/powersync/inspection-repo"
import { useActiveSiteId } from "./use-active-site-id"
import {
  listSubmittedInspectionItems,
  listSubmittedInspectionPhotos,
  listSubmittedInspections,
} from "./inspection-queries"
import {
  isSiteNotFoundError,
  useComponentsQuery,
  useSectionsQuery,
  useSiteQuery,
} from "@repo/domain-hierarchy/api"
import type {
  ComponentTemplateDto,
  FlotationCellDto,
  SectionDto,
} from "@repo/domain-hierarchy/schemas"
import {
  buildComponentWearPivot,
  buildHeatMapCells,
  buildSectionPivot,
  computeSiteKpis,
} from "@repo/domain-hierarchy/services"
import { apiRequest } from "@repo/shared/http"

type SiteAnalyticsPayload = {
  inspections: InspectionRow[]
  items: InspectionItemRow[]
  photos: InspectionPhotoRow[]
}

const EMPTY_SECTIONS: SectionDto[] = []
const EMPTY_COMPONENTS: ComponentTemplateDto[] = []

async function fetchSiteAnalyticsFromApi(
  siteId: string
): Promise<SiteAnalyticsPayload> {
  return apiRequest<SiteAnalyticsPayload>(`/api/sites/${siteId}/analytics`)
}

export function useSiteAnalytics() {
  const siteId = useActiveSiteId()
  const powerSync = usePowerSyncDb()
  const {
    data: site,
    isPending: sitePending,
    isError: siteQueryError,
    error: siteQueryErrorValue,
  } = useSiteQuery(siteId)
  const siteMissingOnServer =
    siteQueryError && isSiteNotFoundError(siteQueryErrorValue)
  const httpSiteId = siteMissingOnServer ? undefined : siteId
  const { data: sections = EMPTY_SECTIONS, isPending: sectionsPending } =
    useSectionsQuery(httpSiteId)
  const { data: components = EMPTY_COMPONENTS, isPending: componentsPending } =
    useComponentsQuery(httpSiteId)

  const sectionIdsKey = useMemo(
    () => sections.map((section) => section.id).join(","),
    [sections]
  )

  const [cells, setCells] = useState<FlotationCellDto[]>([])
  const [inspections, setInspections] = useState<InspectionRow[]>([])
  const [items, setItems] = useState<InspectionItemRow[]>([])
  const [photos, setPhotos] = useState<InspectionPhotoRow[]>([])
  const [isLocalLoading, setIsLocalLoading] = useState(true)
  const [dataSource, setDataSource] = useState<"powersync" | "http" | null>(
    null
  )

  useEffect(() => {
    let cancelled = false

    async function loadCells() {
      if (!siteId || siteMissingOnServer || sectionIdsKey.length === 0) {
        if (!cancelled) {
          setCells((current) => (current.length === 0 ? current : []))
        }
        return
      }

      const responses = await Promise.all(
        sections.map((section) =>
          apiRequest<{ cells: FlotationCellDto[] }>(
            `/api/sites/${siteId}/sections/${section.id}/cells`
          )
        )
      )

      if (!cancelled) {
        const nextCells = responses.flatMap((payload) => payload.cells)
        setCells((current) =>
          current.length === nextCells.length &&
          current.every((cell, index) => cell.id === nextCells[index]?.id)
            ? current
            : nextCells
        )
      }
    }

    void loadCells()
    return () => {
      cancelled = true
    }
  }, [sectionIdsKey, sections, siteId, siteMissingOnServer])

  useEffect(() => {
    let cancelled = false

    async function loadInspectionData() {
      if (!siteId) {
        setIsLocalLoading(false)
        return
      }

      setIsLocalLoading(true)

      if (powerSync) {
        const [nextInspections, nextItems, nextPhotos] = await Promise.all([
          listSubmittedInspections(powerSync),
          listSubmittedInspectionItems(powerSync),
          listSubmittedInspectionPhotos(powerSync),
        ])

        if (!cancelled && nextInspections.length > 0) {
          setInspections(nextInspections)
          setItems(nextItems)
          setPhotos(nextPhotos)
          setDataSource("powersync")
          setIsLocalLoading(false)
          return
        }
      }

      if (siteMissingOnServer) {
        if (!cancelled) {
          setInspections([])
          setItems([])
          setPhotos([])
          setDataSource("powersync")
          setIsLocalLoading(false)
        }
        return
      }

      try {
        const payload = await fetchSiteAnalyticsFromApi(siteId)
        if (!cancelled) {
          setInspections(payload.inspections)
          setItems(payload.items)
          setPhotos(payload.photos)
          setDataSource("http")
        }
      } catch {
        if (!cancelled) {
          setInspections([])
          setItems([])
          setPhotos([])
          setDataSource(null)
        }
      } finally {
        if (!cancelled) {
          setIsLocalLoading(false)
        }
      }
    }

    void loadInspectionData()
    return () => {
      cancelled = true
    }
  }, [powerSync, siteId, siteMissingOnServer])

  const cellIds = useMemo(() => new Set(cells.map((cell) => cell.id)), [cells])
  const siteInspections = useMemo(
    () =>
      inspections
        .filter((inspection) => cellIds.has(inspection.cell_id))
        .map((inspection) => ({
          id: inspection.id,
          cellId: inspection.cell_id,
          artisanId: inspection.artisan_id,
          inspectionDate: inspection.inspection_date,
          status: inspection.status,
        })),
    [inspections, cellIds]
  )
  const siteInspectionIds = useMemo(
    () => new Set(siteInspections.map((inspection) => inspection.id)),
    [siteInspections]
  )
  const siteItems = useMemo(
    () =>
      items
        .filter((item) => siteInspectionIds.has(item.inspection_id))
        .map((item) => ({
          inspectionId: item.inspection_id,
          componentId: item.component_id,
          score: item.score,
          damageNotes: item.damage_notes,
        })),
    [items, siteInspectionIds]
  )
  const analyticsCells = useMemo(
    () =>
      cells.map((cell) => ({
        id: cell.id,
        sectionId: cell.sectionId,
        cellNumber: cell.cellNumber,
      })),
    [cells]
  )

  const heatMapCells = useMemo(
    () =>
      buildHeatMapCells({
        cells: analyticsCells,
        inspections: siteInspections,
        items: siteItems,
      }),
    [analyticsCells, siteInspections, siteItems]
  )
  const kpis = useMemo(
    () =>
      computeSiteKpis({
        cells: analyticsCells,
        inspections: siteInspections,
        items: siteItems,
      }),
    [analyticsCells, siteInspections, siteItems]
  )
  const sectionPivot = useMemo(
    () =>
      buildSectionPivot({
        sections,
        cells: analyticsCells,
        inspections: siteInspections,
        items: siteItems,
      }),
    [sections, analyticsCells, siteInspections, siteItems]
  )
  const componentWear = useMemo(
    () =>
      buildComponentWearPivot({
        components,
        inspections: siteInspections,
        items: siteItems,
      }),
    [components, siteInspections, siteItems]
  )

  const isPending =
    !siteId ||
    sitePending ||
    sectionsPending ||
    componentsPending ||
    isLocalLoading

  return {
    siteId,
    site,
    sections,
    cells,
    components,
    inspections: siteInspections,
    items: siteItems,
    photos: photos.filter((photo) =>
      siteInspectionIds.has(photo.inspection_id)
    ),
    heatMapByCellId: new Map(heatMapCells.map((cell) => [cell.cellId, cell])),
    heatMapCells,
    kpis,
    sectionPivot,
    componentWear,
    dataSource,
    isPending,
  }
}
