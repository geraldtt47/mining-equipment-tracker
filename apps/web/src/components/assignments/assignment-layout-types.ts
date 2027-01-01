import type {
  AssignmentWorkItemFilters,
  EnrichedAssignmentWorkItem,
} from "@/hooks/use-assignment-work-items.ts"
import type { SectionDto, SiteDto } from "@repo/domain-hierarchy/schemas"
import type { OrgUserDto } from "@repo/domain-users/schemas"

export type AssignmentPreviewMode = "artisan" | "manager"

export type UnassignedCellEntry = {
  cell: {
    id: string
    cellNumber: string
    cellType: string
    imageUrl: string | null
    sectionId: string
  }
  sectionName: string
  siteId: string
  siteName: string
  sectionId: string
}

export type AssignmentLayoutProps = {
  mode: AssignmentPreviewMode
  workItems: EnrichedAssignmentWorkItem[]
  unassignedCells: UnassignedCellEntry[]
  sites: SiteDto[]
  sections: SectionDto[]
  artisans: OrgUserDto[]
  filters: AssignmentWorkItemFilters
  onFiltersChange: (filters: AssignmentWorkItemFilters) => void
  onAssignmentChanged: () => void
}
