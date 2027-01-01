import type { InspectionRow } from "@/lib/powersync/inspection-repo"

export type InspectionStatusFilter = "ALL" | "DRAFT" | "SUBMITTED"

export type CellInspectionFilters = {
  searchTerm: string
  statusFilter: InspectionStatusFilter
  artisanFilter: string
}

function matchesSearch(
  inspection: InspectionRow,
  normalizedSearch: string,
  resolveArtisanName: (artisanId: string) => string | undefined
): boolean {
  if (!normalizedSearch) {
    return true
  }

  const formattedDate = new Date(inspection.inspection_date).toLocaleString().toLowerCase()
  const artisanName = (resolveArtisanName(inspection.artisan_id) ?? "Unassigned").toLowerCase()
  const status = inspection.status.toLowerCase()

  return (
    formattedDate.includes(normalizedSearch) ||
    artisanName.includes(normalizedSearch) ||
    status.includes(normalizedSearch)
  )
}

export function filterCellInspections(
  inspections: InspectionRow[],
  filters: CellInspectionFilters,
  resolveArtisanName: (artisanId: string) => string | undefined
): InspectionRow[] {
  const normalizedSearch = filters.searchTerm.trim().toLowerCase()

  return inspections.filter((inspection) => {
    if (filters.statusFilter !== "ALL" && inspection.status !== filters.statusFilter) {
      return false
    }

    if (filters.artisanFilter !== "ALL" && inspection.artisan_id !== filters.artisanFilter) {
      return false
    }

    return matchesSearch(inspection, normalizedSearch, resolveArtisanName)
  })
}
