import { Link } from "react-router-dom"

import { Badge } from "@repo/ui/components/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table"
import { LinkButton } from "@/components/link-button.tsx"
import { DashboardSkeleton } from "@/components/skeletons/dashboard-skeleton.tsx"
import { getSidebarNavIcon } from "@/lib/sidebar-nav-icons.ts"
import { usePlatformOverviewQuery } from "@repo/domain-hierarchy/api"
import { getSidebarNavGroups } from "@repo/domain-users/services"

const adminQuickLinks =
  getSidebarNavGroups("ADMIN")
    .find((group) => group.id === "admin")
    ?.items.filter((navItem) => navItem.href !== "/admin/overview") ?? []

export function AdminOverviewPage() {
  const { data: overview, isPending, isError } = usePlatformOverviewQuery()

  if (isPending) {
    return <DashboardSkeleton />
  }

  if (isError || !overview) {
    return (
      <p className="text-muted-foreground">
        Could not load platform overview. Check that the API is running.
      </p>
    )
  }

  const activeSites = overview.sites.filter(
    (summary) => summary.site.archivedAt === null
  )
  const archivedSites = overview.sites.length - activeSites.length

  const statCards = [
    {
      title: "Mining Sites",
      value: String(activeSites.length),
      hint:
        archivedSites > 0
          ? `${archivedSites} archived`
          : `${overview.totalSections} sections across all sites`,
    },
    {
      title: "Flotation Cells",
      value: String(overview.totalCells),
      hint: `${overview.totalSections} plant sections`,
    },
    {
      title: "Organization Users",
      value: String(overview.userCounts.total),
      hint: `${overview.userCounts.manager} managers · ${overview.userCounts.artisan} artisans`,
    },
    {
      title: "Shift Assignments",
      value: String(overview.assignments.length),
      hint: "Active site, section, and cell scopes",
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-medium">Platform Overview</h1>
        <p className="text-muted-foreground">
          Admin home for site hierarchy, users, and system settings. Detailed
          KPI cards ship in later phases.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((statCard) => (
          <Card key={statCard.title}>
            <CardHeader>
              <CardTitle className="text-sm font-medium">
                {statCard.title}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold">{statCard.value}</p>
              <p className="text-sm text-muted-foreground">{statCard.hint}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Mining Sites</CardTitle>
              <CardDescription>
                Seeded flotation plants configured in the organization.
              </CardDescription>
            </div>
            <LinkButton to="/admin/mining-sites" variant="outline">
              Manage Mining Sites
            </LinkButton>
          </CardHeader>
          <CardContent>
            {overview.sites.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No mining sites yet. Add one from Mining Sites.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Site</TableHead>
                    <TableHead className="text-right">Sections</TableHead>
                    <TableHead className="text-right">Cells</TableHead>
                    <TableHead className="text-right">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {overview.sites.map((siteSummary) => (
                    <TableRow key={siteSummary.site.id}>
                      <TableCell>
                        <Link
                          className="font-medium underline-offset-4 hover:underline"
                          to={`/sites/${siteSummary.site.id}`}
                        >
                          {siteSummary.site.name}
                        </Link>
                        <p className="text-sm text-muted-foreground">
                          {siteSummary.site.slug}
                        </p>
                      </TableCell>
                      <TableCell className="text-right">
                        {siteSummary.sectionCount}
                      </TableCell>
                      <TableCell className="text-right">
                        {siteSummary.cellCount}
                      </TableCell>
                      <TableCell className="text-right">
                        {siteSummary.site.archivedAt ? (
                          <Badge variant="secondary">Archived</Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="border-green-600/20 bg-green-500/10 text-green-700 dark:border-green-500/30 dark:bg-green-500/15 dark:text-green-400"
                          >
                            Active
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick Links</CardTitle>
            <CardDescription>Jump to common admin tasks.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {adminQuickLinks.map((navItem) => {
              const NavIcon = getSidebarNavIcon(navItem.title)

              return (
                <LinkButton
                  className="justify-start gap-2"
                  key={navItem.href}
                  to={navItem.href}
                  variant="outline"
                >
                  <NavIcon aria-hidden className="size-4" />
                  {navItem.title}
                </LinkButton>
              )
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
