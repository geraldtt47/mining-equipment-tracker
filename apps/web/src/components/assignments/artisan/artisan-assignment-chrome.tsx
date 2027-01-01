import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@repo/ui/components/empty"
import { Input } from "@repo/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select"
import { Tabs, TabsList, TabsTrigger } from "@repo/ui/components/tabs"
import { cn } from "@repo/ui/lib/utils"

import { LinkButton } from "@/components/link-button.tsx"
import type { EnrichedAssignmentWorkItem } from "@/hooks/use-assignment-work-items.ts"
import type { SectionDto, SiteDto } from "@repo/domain-hierarchy/schemas"

const ALL_SECTIONS = "all"

type ArtisanAssignmentSiteTabsProps = {
  assignedSites: SiteDto[]
  activeSiteId: string | undefined
  onSiteChange: (siteId: string) => void
  className?: string
}

export function ArtisanAssignmentSiteTabs({
  assignedSites,
  activeSiteId,
  onSiteChange,
  className,
}: ArtisanAssignmentSiteTabsProps) {
  if (assignedSites.length <= 1) {
    return null
  }

  return (
    <Tabs
      className={cn("w-full", className)}
      onValueChange={onSiteChange}
      value={activeSiteId ?? assignedSites[0]?.id}
    >
      <TabsList className="h-auto max-w-full flex-wrap justify-start">
        {assignedSites.map((site) => (
          <TabsTrigger
            aria-current={site.id === activeSiteId ? "page" : undefined}
            key={site.id}
            value={site.id}
          >
            {site.name}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}

type ArtisanAssignmentSearchProps = {
  search: string
  onSearchChange: (search: string) => void
  className?: string
}

export function ArtisanAssignmentSearch({
  search,
  onSearchChange,
  className,
}: ArtisanAssignmentSearchProps) {
  return (
    <Input
      className={className}
      onChange={(event) => {
        onSearchChange(event.target.value)
      }}
      placeholder="Search cells or sections…"
      value={search}
    />
  )
}

type ArtisanAssignmentSectionFilterProps = {
  sections: SectionDto[]
  sectionId: string | undefined
  onSectionChange: (sectionId: string | undefined) => void
  className?: string
}

export function ArtisanAssignmentSectionFilter({
  sections,
  sectionId,
  onSectionChange,
  className,
}: ArtisanAssignmentSectionFilterProps) {
  return (
    <Select
      onValueChange={(value) => {
        onSectionChange(value === ALL_SECTIONS ? undefined : value)
      }}
      value={sectionId ?? ALL_SECTIONS}
    >
      <SelectTrigger className={cn("w-full", className)}>
        <SelectValue placeholder="Section" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL_SECTIONS}>All Sections</SelectItem>
        {sections.map((section) => (
          <SelectItem key={section.id} value={section.id}>
            {section.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

type ArtisanAssignmentChromeProps = {
  assignedSites: SiteDto[]
  activeSiteId: string | undefined
  onSiteChange: (siteId: string) => void
  search: string
  onSearchChange: (search: string) => void
  sections: SectionDto[]
  sectionId: string | undefined
  onSectionChange: (sectionId: string | undefined) => void
  className?: string
}

export function ArtisanAssignmentChrome({
  assignedSites,
  activeSiteId,
  onSiteChange,
  search,
  onSearchChange,
  sections,
  sectionId,
  onSectionChange,
  className,
}: ArtisanAssignmentChromeProps) {
  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <ArtisanAssignmentSiteTabs
        activeSiteId={activeSiteId}
        assignedSites={assignedSites}
        onSiteChange={onSiteChange}
      />

      <div className="flex flex-col gap-2 sm:flex-row">
        <ArtisanAssignmentSearch
          className="sm:flex-1"
          onSearchChange={onSearchChange}
          search={search}
        />
        <ArtisanAssignmentSectionFilter
          className="w-full sm:w-48"
          onSectionChange={onSectionChange}
          sectionId={sectionId}
          sections={sections}
        />
      </div>
    </div>
  )
}

type ArtisanAssignmentEmptyStateProps = {
  hasAssignments: boolean
  hasFilteredResults: boolean
}

export function ArtisanAssignmentEmptyState({
  hasAssignments,
  hasFilteredResults,
}: ArtisanAssignmentEmptyStateProps) {
  if (!hasAssignments) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>No Shift Assignments</EmptyTitle>
          <EmptyDescription>
            A manager will assign you to flotation cells for this shift.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  if (!hasFilteredResults) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>No cells match your filters</EmptyTitle>
          <EmptyDescription>
            Try a different search term or section.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return null
}

type ArtisanAssignmentOpenLinkProps = {
  workItem: EnrichedAssignmentWorkItem
  className?: string
  showNavIcon?: boolean
}

export function ArtisanAssignmentOpenLink({
  workItem,
  className,
  showNavIcon = true,
}: ArtisanAssignmentOpenLinkProps) {
  return (
    <LinkButton
      className={cn("min-h-11", className)}
      showNavIcon={showNavIcon}
      size="sm"
      to={`/sites/${workItem.siteId}/cells/${workItem.cellId}`}
      variant="outline"
    >
      Open
    </LinkButton>
  )
}
