import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/card"
import type { SiteKpis } from "@repo/domain-hierarchy/services"

type KpiCardsProps = {
  kpis: SiteKpis
}

export function KpiCards({ kpis }: KpiCardsProps) {
  const cards = [
    {
      title: "Plant Health",
      value: `${kpis.plantHealthPercent}%`,
      hint: "Cells with worst score 3+",
    },
    {
      title: "Critical Alerts",
      value: String(kpis.criticalAlertCount),
      hint: "Cells with score 1 or 2",
    },
    {
      title: "Shift Completion",
      value: `${kpis.shiftCompletionPercent}%`,
      hint: `${kpis.inspectedCellCount} of ${kpis.totalCellCount} cells`,
    },
  ]

  return (
    <div className="grid gap-3 md:grid-cols-3">
      {cards.map((card) => (
        <Card key={card.title}>
          <CardHeader>
            <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold">{card.value}</p>
            <p className="text-sm text-muted-foreground">{card.hint}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
