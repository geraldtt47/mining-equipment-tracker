import type { EnrichedAssignmentWorkItem } from "@/hooks/use-assignment-work-items.ts"
import type { SectionDto, SiteDto } from "@repo/domain-hierarchy/schemas"

export type ArtisanAssignmentLayoutProps = {
  workItems: EnrichedAssignmentWorkItem[]
  sites: SiteDto[]
  sections: SectionDto[]
}

export type ArtisanAssignmentViewState = {
  activeSiteId: string | undefined
  setActiveSiteId: (siteId: string) => void
  search: string
  setSearch: (search: string) => void
  sectionId: string | undefined
  setSectionId: (sectionId: string | undefined) => void
  filteredWorkItems: EnrichedAssignmentWorkItem[]
  assignedSites: SiteDto[]
  activeSiteSections: SectionDto[]
}
