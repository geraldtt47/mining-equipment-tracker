import { Input } from "@repo/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select"

import type { AssignmentWorkItemFilters } from "@/hooks/use-assignment-work-items.ts"
import type { SectionDto, SiteDto } from "@repo/domain-hierarchy/schemas"
import type { OrgUserDto } from "@repo/domain-users/schemas"

const ALL_SITES = "all"
const ALL_SECTIONS = "all"
const ALL_ARTISANS = "all"
const ALL_ASSIGNMENT_STATUS = "all"

type AssignmentFiltersBarProps = {
  mode: "artisan" | "manager"
  sites: SiteDto[]
  sections: SectionDto[]
  artisans: OrgUserDto[]
  filters: AssignmentWorkItemFilters
  onFiltersChange: (filters: AssignmentWorkItemFilters) => void
}

export function AssignmentFiltersBar({
  mode,
  sites,
  sections,
  artisans,
  filters,
  onFiltersChange,
}: AssignmentFiltersBarProps) {
  const filteredSections = filters.siteId
    ? sections.filter((section) => section.siteId === filters.siteId)
    : sections

  return (
    <div className="flex w-full flex-col gap-2 lg:flex-row lg:flex-nowrap lg:items-center">
      <Input
        className="lg:min-w-0 lg:flex-1"
        onChange={(event) => {
          onFiltersChange({ ...filters, search: event.target.value })
        }}
        placeholder="Search cells, sites, artisans…"
        value={filters.search ?? ""}
      />

      <Select
        onValueChange={(value) => {
          onFiltersChange({
            ...filters,
            siteId: value === ALL_SITES ? undefined : value,
            sectionId: undefined,
          })
        }}
        value={filters.siteId ?? ALL_SITES}
      >
        <SelectTrigger className="w-full shrink-0 lg:w-36">
          <SelectValue placeholder="Site" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_SITES}>All Sites</SelectItem>
          {sites.map((site) => (
            <SelectItem key={site.id} value={site.id}>
              {site.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        onValueChange={(value) => {
          onFiltersChange({
            ...filters,
            sectionId: value === ALL_SECTIONS ? undefined : value,
          })
        }}
        value={filters.sectionId ?? ALL_SECTIONS}
      >
        <SelectTrigger className="w-full shrink-0 lg:w-36">
          <SelectValue placeholder="Section" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_SECTIONS}>All Sections</SelectItem>
          {filteredSections.map((section) => (
            <SelectItem key={section.id} value={section.id}>
              {section.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {mode === "manager" ? (
        <>
          <Select
            onValueChange={(value) => {
              onFiltersChange({
                ...filters,
                assignmentStatus:
                  value === ALL_ASSIGNMENT_STATUS
                    ? undefined
                    : (value as AssignmentWorkItemFilters["assignmentStatus"]),
              })
            }}
            value={filters.assignmentStatus ?? ALL_ASSIGNMENT_STATUS}
          >
            <SelectTrigger className="w-full shrink-0 lg:w-36">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_ASSIGNMENT_STATUS}>All Cells</SelectItem>
              <SelectItem value="assigned">Assigned</SelectItem>
              <SelectItem value="unassigned">Unassigned</SelectItem>
            </SelectContent>
          </Select>

          <Select
            onValueChange={(value) => {
              onFiltersChange({
                ...filters,
                artisanId: value === ALL_ARTISANS ? undefined : value,
              })
            }}
            value={filters.artisanId ?? ALL_ARTISANS}
          >
            <SelectTrigger className="w-full shrink-0 lg:w-40">
              <SelectValue placeholder="Artisan" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_ARTISANS}>All Artisans</SelectItem>
              {artisans.map((artisan) => (
                <SelectItem key={artisan.id} value={artisan.id}>
                  {artisan.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </>
      ) : null}
    </div>
  )
}
