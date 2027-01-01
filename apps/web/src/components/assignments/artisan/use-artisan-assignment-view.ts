import { useMemo, useState } from "react"

import type { EnrichedAssignmentWorkItem } from "@/hooks/use-assignment-work-items.ts"

import type { ArtisanAssignmentViewState } from "./artisan-assignment-types.ts"
import {
  filterArtisanAssignmentsBySection,
  filterArtisanAssignmentsBySite,
  getAssignedSites,
  getSectionsForSite,
  matchesArtisanAssignmentSearch,
} from "./artisan-assignment-utils.ts"
import type { SectionDto, SiteDto } from "@repo/domain-hierarchy/schemas"

export function useArtisanAssignmentView(
  workItems: EnrichedAssignmentWorkItem[],
  sites: SiteDto[],
  sections: SectionDto[]
): ArtisanAssignmentViewState {
  const assignedSites = useMemo(
    () => getAssignedSites(workItems, sites),
    [sites, workItems]
  )
  const [preferredSiteId, setPreferredSiteId] = useState<string | undefined>(
    assignedSites[0]?.id
  )
  const [search, setSearch] = useState("")
  const [sectionId, setSectionId] = useState<string | undefined>(undefined)

  const activeSiteId = useMemo(() => {
    if (assignedSites.length === 0) {
      return undefined
    }

    const preferredSiteStillAssigned = assignedSites.some(
      (site) => site.id === preferredSiteId
    )

    if (preferredSiteStillAssigned) {
      return preferredSiteId
    }

    return assignedSites[0]?.id
  }, [assignedSites, preferredSiteId])

  const activeSiteSections = useMemo(
    () => getSectionsForSite(sections, activeSiteId, workItems),
    [activeSiteId, sections, workItems]
  )

  const resolvedSectionId = useMemo(() => {
    if (!sectionId) {
      return undefined
    }

    return activeSiteSections.some((section) => section.id === sectionId)
      ? sectionId
      : undefined
  }, [activeSiteSections, sectionId])

  function handleSiteChange(siteId: string) {
    setPreferredSiteId(siteId)
    setSectionId(undefined)
    setSearch("")
  }

  const filteredWorkItems = useMemo(() => {
    const siteFiltered = filterArtisanAssignmentsBySite(workItems, activeSiteId)
    const sectionFiltered = filterArtisanAssignmentsBySection(
      siteFiltered,
      resolvedSectionId
    )

    return sectionFiltered.filter((workItem) =>
      matchesArtisanAssignmentSearch(workItem, search)
    )
  }, [activeSiteId, resolvedSectionId, search, workItems])

  return {
    activeSiteId,
    setActiveSiteId: handleSiteChange,
    search,
    setSearch,
    sectionId,
    setSectionId,
    filteredWorkItems,
    assignedSites,
    activeSiteSections,
  }
}
