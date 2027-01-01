import type {
  InspectionItemRow,
  InspectionRow,
} from "@/lib/powersync/inspection-repo"
import type {
  FlotationCellDto,
  SectionDto,
  SiteDto,
} from "@repo/domain-hierarchy/schemas"
import { getWorstScore } from "@repo/domain-hierarchy/services"

export type ArtisanHistoryStatusFilter = "ALL" | "DRAFT" | "SUBMITTED"

export type ArtisanHistoryFilters = {
  searchTerm: string
  statusFilter: ArtisanHistoryStatusFilter
}

export type EnrichedArtisanHistoryRow = {
  inspection: InspectionRow
  cellNumber: string
  siteId: string | null
  siteName: string
  sectionName: string
  worstScore: number | null
}

export function computeWorstScoreForInspection(
  inspection: InspectionRow,
  items: InspectionItemRow[]
): number | null {
  if (inspection.status !== "SUBMITTED") {
    return null
  }

  return getWorstScore(items.map((item) => ({ score: item.score })))
}

export function buildEnrichedArtisanHistoryRow(input: {
  inspection: InspectionRow
  cell?: FlotationCellDto | null
  section?: SectionDto | null
  site?: SiteDto | null
  worstScore: number | null
}): EnrichedArtisanHistoryRow {
  return {
    inspection: input.inspection,
    cellNumber: input.cell?.cellNumber ?? input.inspection.cell_id,
    siteId: input.site?.id ?? input.section?.siteId ?? null,
    siteName: input.site?.name ?? "—",
    sectionName: input.section?.name ?? "—",
    worstScore: input.worstScore,
  }
}

function matchesArtisanHistorySearch(
  row: EnrichedArtisanHistoryRow,
  normalizedSearch: string
): boolean {
  if (!normalizedSearch) {
    return true
  }

  const formattedDate = new Date(row.inspection.inspection_date)
    .toLocaleString()
    .toLowerCase()
  const status = row.inspection.status.toLowerCase()

  return (
    row.cellNumber.toLowerCase().includes(normalizedSearch) ||
    row.siteName.toLowerCase().includes(normalizedSearch) ||
    row.sectionName.toLowerCase().includes(normalizedSearch) ||
    formattedDate.includes(normalizedSearch) ||
    status.includes(normalizedSearch)
  )
}

export function filterArtisanHistoryRows(
  rows: EnrichedArtisanHistoryRow[],
  filters: ArtisanHistoryFilters
): EnrichedArtisanHistoryRow[] {
  const normalizedSearch = filters.searchTerm.trim().toLowerCase()

  return rows.filter((row) => {
    if (
      filters.statusFilter !== "ALL" &&
      row.inspection.status !== filters.statusFilter
    ) {
      return false
    }

    return matchesArtisanHistorySearch(row, normalizedSearch)
  })
}

export function countArtisanHistoryByStatus(
  rows: EnrichedArtisanHistoryRow[]
): {
  draftCount: number
  submittedCount: number
} {
  let draftCount = 0
  let submittedCount = 0

  for (const row of rows) {
    if (row.inspection.status === "DRAFT") {
      draftCount += 1
    } else if (row.inspection.status === "SUBMITTED") {
      submittedCount += 1
    }
  }

  return { draftCount, submittedCount }
}
