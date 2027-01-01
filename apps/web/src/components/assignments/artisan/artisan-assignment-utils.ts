import type { EnrichedAssignmentWorkItem } from "@/hooks/use-assignment-work-items.ts"
import type { SectionDto, SiteDto } from "@repo/domain-hierarchy/schemas"

export function getAssignedSites(
  workItems: EnrichedAssignmentWorkItem[],
  sites: SiteDto[]
): SiteDto[] {
  const siteIds = new Set(workItems.map((workItem) => workItem.siteId))

  return sites.filter((site) => siteIds.has(site.id))
}

export function getSectionsForSite(
  sections: SectionDto[],
  activeSiteId: string | undefined,
  workItems: EnrichedAssignmentWorkItem[]
): SectionDto[] {
  if (!activeSiteId) {
    return []
  }

  const assignedSectionIds = new Set(
    workItems
      .filter((workItem) => workItem.siteId === activeSiteId)
      .map((workItem) => workItem.sectionId)
  )

  return sections.filter(
    (section) =>
      section.siteId === activeSiteId && assignedSectionIds.has(section.id)
  )
}

export function matchesArtisanAssignmentSearch(
  workItem: EnrichedAssignmentWorkItem,
  search: string
): boolean {
  const searchTerm = search.trim().toLowerCase()

  if (!searchTerm) {
    return true
  }

  const haystack = [
    workItem.cellNumber,
    workItem.sectionName,
    workItem.siteName,
  ]
    .join(" ")
    .toLowerCase()

  return haystack.includes(searchTerm)
}

export function filterArtisanAssignmentsBySite(
  workItems: EnrichedAssignmentWorkItem[],
  activeSiteId: string | undefined
): EnrichedAssignmentWorkItem[] {
  if (!activeSiteId) {
    return workItems
  }

  return workItems.filter((workItem) => workItem.siteId === activeSiteId)
}

export function filterArtisanAssignmentsBySection(
  workItems: EnrichedAssignmentWorkItem[],
  sectionId: string | undefined
): EnrichedAssignmentWorkItem[] {
  if (!sectionId) {
    return workItems
  }

  return workItems.filter((workItem) => workItem.sectionId === sectionId)
}
