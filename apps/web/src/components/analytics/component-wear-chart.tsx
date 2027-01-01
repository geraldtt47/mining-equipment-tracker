import { Bar, BarChart, CartesianGrid, XAxis } from "recharts"

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@repo/ui/components/chart"
import type { ComponentWearRow } from "@repo/domain-hierarchy/services"

const chartConfig = {
  severelyDamaged: {
    label: "Severely Damaged",
    color: "var(--color-destructive)",
  },
  longTermReplacement: {
    label: "Long-term Replacement",
    color: "oklch(0.7 0.18 55)",
  },
  monitor: { label: "Monitor", color: "oklch(0.85 0.16 95)" },
  adequate: { label: "Adequate", color: "oklch(0.65 0.17 145)" },
  notInspected: {
    label: "Not Inspected",
    color: "var(--color-muted-foreground)",
  },
} satisfies ChartConfig

type ComponentWearChartProps = {
  rows: ComponentWearRow[]
}

export function ComponentWearChart({ rows }: ComponentWearChartProps) {
  const data = rows.map((row) => ({
    component: row.componentName,
    ...row.conditionCounts,
  }))

  return (
    <ChartContainer className="min-h-64 w-full" config={chartConfig}>
      <BarChart data={data}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="component" tickLine={false} axisLine={false} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar
          dataKey="severelyDamaged"
          fill="var(--color-severelyDamaged)"
          stackId="a"
        />
        <Bar
          dataKey="longTermReplacement"
          fill="var(--color-longTermReplacement)"
          stackId="a"
        />
        <Bar dataKey="monitor" fill="var(--color-monitor)" stackId="a" />
        <Bar dataKey="adequate" fill="var(--color-adequate)" stackId="a" />
        <Bar
          dataKey="notInspected"
          fill="var(--color-notInspected)"
          stackId="a"
        />
      </BarChart>
    </ChartContainer>
  )
}
