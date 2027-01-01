import { useEffect, useState } from "react"
import { useQuery } from "@tanstack/react-query"

import { usePowerSyncDb } from "@/lib/powersync/powersync-context"
import {
  getCellById,
  getSectionById,
  getSiteById,
  listAssignmentsForUser,
  listCells,
  listCellsForSite,
  listComponentTemplatesForSite,
  listSections,
  listSectionsForSite,
  listSites,
} from "@/lib/powersync/hierarchy-repo"
import { useAssignmentsQuery } from "@repo/domain-assignments/api"
import type { AssignmentDto } from "@repo/domain-assignments/schemas"
import { useSitesQuery } from "@repo/domain-hierarchy/api"
import type {
  ComponentTemplateDto,
  FlotationCellDto,
  SectionDto,
  SiteDto,
} from "@repo/domain-hierarchy/schemas"
import { apiRequest } from "@repo/shared/http"

const HIERARCHY_POLL_MS = 4000

const EMPTY_SITES: SiteDto[] = []
const EMPTY_SECTIONS: SectionDto[] = []
const EMPTY_CELLS: FlotationCellDto[] = []

async function fetchHierarchyFromHttp(siteId?: string): Promise<{
  sites: SiteDto[]
  sections: SectionDto[]
  cells: FlotationCellDto[]
}> {
  const sitesPayload = await apiRequest<{ sites: SiteDto[] }>("/api/sites")
  const sites = sitesPayload.sites
  const targetSites = siteId
    ? sites.filter((site) => site.id === siteId)
    : sites

  const sections: SectionDto[] = []
  const cells: FlotationCellDto[] = []

  for (const site of targetSites) {
    const sectionsPayload = await apiRequest<{ sections: SectionDto[] }>(
      `/api/sites/${site.id}/sections`
    )
    sections.push(...sectionsPayload.sections)

    for (const section of sectionsPayload.sections) {
      const cellsPayload = await apiRequest<{ cells: FlotationCellDto[] }>(
        `/api/sites/${site.id}/sections/${section.id}/cells`
      )
      cells.push(...cellsPayload.cells)
    }
  }

  return { sites, sections, cells }
}

function resetHierarchyState(
  setSites: (sites: SiteDto[]) => void,
  setSections: (sections: SectionDto[]) => void,
  setCells: (cells: FlotationCellDto[]) => void,
  setIsReady: (isReady: boolean) => void
) {
  queueMicrotask(() => {
    setSites([])
    setSections([])
    setCells([])
    setIsReady(false)
  })
}

function resetAssignmentState(
  setLocalAssignments: (assignments: AssignmentDto[]) => void,
  setIsReady: (isReady: boolean) => void
) {
  queueMicrotask(() => {
    setLocalAssignments([])
    setIsReady(false)
  })
}

function resetSiteListState(
  setLocalSites: (sites: SiteDto[]) => void,
  setIsReady: (isReady: boolean) => void
) {
  queueMicrotask(() => {
    setLocalSites([])
    setIsReady(false)
  })
}

export function useLocalHierarchy(siteId?: string) {
  const powerSync = usePowerSyncDb()
  const [sites, setSites] = useState<SiteDto[]>([])
  const [sections, setSections] = useState<SectionDto[]>([])
  const [cells, setCells] = useState<FlotationCellDto[]>([])
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    if (!powerSync) {
      resetHierarchyState(setSites, setSections, setCells, setIsReady)
      return
    }

    let cancelled = false

    const refresh = async () => {
      const [nextSites, nextSections, nextCells] = await Promise.all([
        listSites(powerSync),
        siteId
          ? listSectionsForSite(powerSync, siteId)
          : listSections(powerSync),
        siteId ? listCellsForSite(powerSync, siteId) : listCells(powerSync),
      ])

      if (!cancelled) {
        setSites(nextSites)
        setSections(nextSections)
        setCells(nextCells)
        setIsReady(true)
      }
    }

    const intervalId = window.setInterval(() => {
      void refresh()
    }, HIERARCHY_POLL_MS)
    const timeoutId = window.setTimeout(() => {
      void refresh()
    }, 0)

    return () => {
      cancelled = true
      window.clearInterval(intervalId)
      window.clearTimeout(timeoutId)
    }
  }, [powerSync, siteId])

  const localHasHierarchyData =
    sites.length > 0 || sections.length > 0 || cells.length > 0
  const powerSyncHierarchyActive = Boolean(
    powerSync && isReady && localHasHierarchyData
  )

  const httpHierarchyQuery = useQuery({
    queryKey: ["local-hierarchy-http", siteId],
    enabled: Boolean(
      !powerSync || (powerSync && isReady && !localHasHierarchyData)
    ),
    queryFn: () => fetchHierarchyFromHttp(siteId),
  })

  if (powerSyncHierarchyActive) {
    return {
      powerSync,
      sites,
      sections,
      cells,
      isReady: true,
    }
  }

  const httpHierarchy = httpHierarchyQuery.data
  const isHttpFallback =
    !powerSync || (powerSync && isReady && !localHasHierarchyData)
  const httpHierarchyReady =
    httpHierarchyQuery.isSuccess || httpHierarchyQuery.isError

  return {
    powerSync,
    sites: httpHierarchy?.sites ?? EMPTY_SITES,
    sections: httpHierarchy?.sections ?? EMPTY_SECTIONS,
    cells: httpHierarchy?.cells ?? EMPTY_CELLS,
    isReady: powerSyncHierarchyActive
      ? true
      : isHttpFallback
        ? httpHierarchyReady
        : Boolean(powerSync && isReady),
  }
}

export function useLocalCellQuery(cellId: string | undefined) {
  const powerSync = usePowerSyncDb()

  return useQuery({
    queryKey: ["local-cell", cellId, powerSync ? "connected" : "disconnected"],
    enabled: Boolean(powerSync && cellId),
    queryFn: async () => {
      if (!powerSync || !cellId) {
        return null
      }

      return getCellById(powerSync, cellId)
    },
  })
}

export function useLocalComponentsQuery(siteId: string | undefined) {
  const powerSync = usePowerSyncDb()

  return useQuery({
    queryKey: [
      "local-components",
      siteId,
      powerSync ? "connected" : "disconnected",
    ],
    enabled: Boolean(powerSync && siteId),
    queryFn: async () => {
      if (!powerSync || !siteId) {
        return [] as ComponentTemplateDto[]
      }

      return listComponentTemplatesForSite(powerSync, siteId)
    },
  })
}

export function useLocalAssignments(
  userId: string | undefined,
  options: { mode: "artisan" | "manager"; siteId?: string }
) {
  const powerSync = usePowerSyncDb()
  const httpAssignments = useAssignmentsQuery(
    options.mode === "manager" && options.siteId
      ? { siteId: options.siteId }
      : {}
  )
  const [localAssignments, setLocalAssignments] = useState<AssignmentDto[]>([])
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    if (!powerSync || !userId || options.mode !== "artisan") {
      resetAssignmentState(setLocalAssignments, setIsReady)
      return
    }

    let cancelled = false

    const refresh = async () => {
      const assignments = await listAssignmentsForUser(powerSync, userId)
      if (!cancelled) {
        setLocalAssignments(assignments)
        setIsReady(true)
      }
    }

    const intervalId = window.setInterval(() => {
      void refresh()
    }, HIERARCHY_POLL_MS)
    const timeoutId = window.setTimeout(() => {
      void refresh()
    }, 0)

    return () => {
      cancelled = true
      window.clearInterval(intervalId)
      window.clearTimeout(timeoutId)
    }
  }, [options.mode, powerSync, userId])

  if (
    powerSync &&
    options.mode === "artisan" &&
    userId &&
    isReady &&
    localAssignments.length > 0
  ) {
    return {
      assignments: localAssignments,
      isPending: false,
      source: "powersync" as const,
    }
  }

  const assignmentsPending =
    httpAssignments.isPending ||
    Boolean(powerSync && options.mode === "artisan" && userId && !isReady)

  return {
    assignments: httpAssignments.data ?? [],
    isPending: assignmentsPending,
    source: "http" as const,
  }
}

export function useLocalSites() {
  const powerSync = usePowerSyncDb()
  const [localSites, setLocalSites] = useState<SiteDto[]>([])
  const [isReady, setIsReady] = useState(false)
  const shouldFetchHttpSites =
    !powerSync || (isReady && localSites.length === 0)
  const httpSites = useSitesQuery({ enabled: shouldFetchHttpSites })

  useEffect(() => {
    if (!powerSync) {
      resetSiteListState(setLocalSites, setIsReady)
      return
    }

    let cancelled = false

    const refresh = async () => {
      const nextSites = await listSites(powerSync)
      if (!cancelled) {
        setLocalSites(nextSites)
        setIsReady(true)
      }
    }

    const intervalId = window.setInterval(() => {
      void refresh()
    }, HIERARCHY_POLL_MS)
    const timeoutId = window.setTimeout(() => {
      void refresh()
    }, 0)

    return () => {
      cancelled = true
      window.clearInterval(intervalId)
      window.clearTimeout(timeoutId)
    }
  }, [powerSync])

  if (powerSync && isReady && localSites.length > 0) {
    return {
      sites: localSites,
      isPending: false,
      source: "powersync" as const,
    }
  }

  return {
    sites: httpSites.data ?? [],
    isPending: httpSites.isPending,
    source: "http" as const,
  }
}

export async function resolveLocalHierarchyContext(input: {
  powerSync: NonNullable<ReturnType<typeof usePowerSyncDb>>
  cellId: string
}): Promise<{
  cell: FlotationCellDto | null
  section: SectionDto | null
  site: SiteDto | null
}> {
  const cell = await getCellById(input.powerSync, input.cellId)
  if (!cell) {
    return { cell: null, section: null, site: null }
  }

  const section = await getSectionById(input.powerSync, cell.sectionId)
  if (!section) {
    return { cell, section: null, site: null }
  }

  const site = await getSiteById(input.powerSync, section.siteId)
  return { cell, section, site }
}

export async function fetchCellFromHttp(
  cellId: string
): Promise<FlotationCellDto | null> {
  try {
    const payload = await apiRequest<{ cell: FlotationCellDto }>(
      `/api/cells/${cellId}`
    )
    return payload.cell
  } catch {
    return null
  }
}
