import { LinkButton } from "@/components/link-button.tsx"
import { HeatMapGrid } from "@/components/analytics/heat-map-grid.tsx"
import { KpiCards } from "@/components/analytics/kpi-cards.tsx"
import { ScoreLegend } from "@/components/analytics/score-legend.tsx"
import { DashboardSkeleton } from "@/components/skeletons/dashboard-skeleton.tsx"
import { useSiteAnalytics } from "@/lib/analytics/use-site-analytics.ts"

export function ManagerDashboardPage() {
  const { siteId, site, sections, heatMapCells, kpis, isPending } = useSiteAnalytics()

  if (isPending) {
    return <DashboardSkeleton />
  }

  if (!siteId || !site) {
    return <p className="text-muted-foreground">Select a mining site to view the heat map.</p>
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-medium">Site Dashboard</h1>
          <p className="text-muted-foreground">{site.name}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <LinkButton to="/manager/reports" variant="outline">
            Reports
          </LinkButton>
          <LinkButton to="/manager/damage-review" variant="outline">
            Damage Review
          </LinkButton>
        </div>
      </div>
      <KpiCards kpis={kpis} />
      <ScoreLegend />
      <HeatMapGrid heatMapCells={heatMapCells} sections={sections} siteId={siteId} />
    </div>
  )
}
