import {
  ArtisanAssignmentChrome,
  ArtisanAssignmentEmptyState,
  ArtisanAssignmentOpenLink,
} from "@/components/assignments/artisan/artisan-assignment-chrome.tsx"
import type { ArtisanAssignmentLayoutProps } from "@/components/assignments/artisan/artisan-assignment-types.ts"
import { useArtisanAssignmentView } from "@/components/assignments/artisan/use-artisan-assignment-view.ts"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table"

export function ArtisanAssignmentsLayout({ workItems, sites, sections }: ArtisanAssignmentLayoutProps) {
  const view = useArtisanAssignmentView(workItems, sites, sections)

  return (
    <div className="flex flex-col gap-4">
      <ArtisanAssignmentChrome
        activeSiteId={view.activeSiteId}
        assignedSites={view.assignedSites}
        onSearchChange={view.setSearch}
        onSectionChange={view.setSectionId}
        onSiteChange={view.setActiveSiteId}
        search={view.search}
        sectionId={view.sectionId}
        sections={view.activeSiteSections}
      />

      <ArtisanAssignmentEmptyState
        hasAssignments={workItems.length > 0}
        hasFilteredResults={view.filteredWorkItems.length > 0}
      />

      {view.filteredWorkItems.length > 0 ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-[0.65rem] tracking-[0.12em] uppercase">Cell No.</TableHead>
              <TableHead className="text-[0.65rem] tracking-[0.12em] uppercase">Section</TableHead>
              <TableHead className="text-right text-[0.65rem] tracking-[0.12em] uppercase">
                Action
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {view.filteredWorkItems.map((workItem) => (
              <TableRow key={`${workItem.assignmentId}-${workItem.cellId}`}>
                <TableCell className="font-mono font-semibold">{workItem.cellNumber}</TableCell>
                <TableCell className="text-muted-foreground">{workItem.sectionName}</TableCell>
                <TableCell className="text-right">
                  <ArtisanAssignmentOpenLink workItem={workItem} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : null}
    </div>
  )
}
