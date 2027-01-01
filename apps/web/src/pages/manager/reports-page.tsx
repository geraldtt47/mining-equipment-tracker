import { useMemo, useState } from "react"

import { Button } from "@repo/ui/components/button"
import { Input } from "@repo/ui/components/input"
import { AnalyticsPivotTable } from "@/components/analytics/analytics-pivot-table.tsx"
import { ComponentWearChart } from "@/components/analytics/component-wear-chart.tsx"
import {
  InspectionExportTable,
  type InspectionExportRow,
} from "@/components/analytics/inspection-export-table.tsx"
import { DashboardSkeleton } from "@/components/skeletons/dashboard-skeleton.tsx"
import { downloadCsv } from "@/lib/analytics/export-csv.ts"
import { downloadExcelTable } from "@/lib/analytics/export-xlsx.ts"
import { downloadPdfTable } from "@/lib/analytics/export-pdf.ts"
import { useSiteAnalytics } from "@/lib/analytics/use-site-analytics.ts"
import { resolveExportLogoDataUrl } from "@/lib/settings/resolve-export-logo.ts"
import { useMediaViewMutation } from "@repo/domain-inspections/api"
import { useExportSettingsQuery } from "@repo/domain-users/api"

export function ManagerReportsPage() {
  const {
    site,
    sections,
    cells,
    components,
    inspections,
    items,
    sectionPivot,
    componentWear,
    isPending,
  } = useSiteAnalytics()
  const { data: exportSettings } = useExportSettingsQuery()
  const mediaView = useMediaViewMutation()
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")

  const exportRows = useMemo(() => {
    const cellById = new Map(cells.map((cell) => [cell.id, cell]))
    const sectionById = new Map(
      sections.map((section) => [section.id, section])
    )
    const itemsByInspection = new Map<string, typeof items>()

    for (const item of items) {
      const existing = itemsByInspection.get(item.inspectionId) ?? []
      existing.push(item)
      itemsByInspection.set(item.inspectionId, existing)
    }

    return inspections
      .filter((inspection) => {
        const date = inspection.inspectionDate.slice(0, 10)
        if (dateFrom && date < dateFrom) {
          return false
        }
        if (dateTo && date > dateTo) {
          return false
        }
        return true
      })
      .map((inspection): InspectionExportRow => {
        const cell = cellById.get(inspection.cellId)
        const scoresByComponentId: Record<string, number | null> = {}

        for (const item of itemsByInspection.get(inspection.id) ?? []) {
          scoresByComponentId[item.componentId] = item.score
        }

        return {
          inspectionId: inspection.id,
          inspectionDate: inspection.inspectionDate,
          sectionName: cell
            ? (sectionById.get(cell.sectionId)?.name ?? "")
            : "",
          cellNumber: cell?.cellNumber ?? inspection.cellId,
          scoresByComponentId,
        }
      })
  }, [cells, sections, inspections, items, dateFrom, dateTo])

  async function loadExportLogoDataUrl(): Promise<string | null> {
    return resolveExportLogoDataUrl(
      exportSettings?.exportLogoStorageKey,
      async (storageKey) => (await mediaView.mutateAsync(storageKey)).viewUrl
    )
  }

  function handleExportCsv() {
    const head = [
      "Date",
      "Section",
      "Cell No.",
      ...components.map((component) => component.name),
    ]
    const body = exportRows.map((row) => [
      row.inspectionDate.slice(0, 10),
      row.sectionName,
      row.cellNumber,
      ...components.map((component) =>
        String(row.scoresByComponentId[component.id] ?? "")
      ),
    ])
    downloadCsv(`${site?.slug ?? "site"}-inspections.csv`, [head, ...body])
  }

  async function handleExportPdf() {
    const head = [
      "Date",
      "Section",
      "Cell No.",
      ...components.map((component) => component.name),
    ]
    const scoreColumnIndexes = components.map((_component, index) => index + 3)
    const exportLogoDataUrl = await loadExportLogoDataUrl()

    await downloadPdfTable({
      filename: `${site?.slug ?? "site"}-inspections.pdf`,
      title: `${site?.name ?? "Site"} inspections`,
      head,
      body: exportRows.map((row) => [
        row.inspectionDate.slice(0, 10),
        row.sectionName,
        row.cellNumber,
        ...components.map((component) =>
          String(row.scoresByComponentId[component.id] ?? "")
        ),
      ]),
      scoreColumnIndexes,
      exportLogoDataUrl,
    })
  }

  async function handleExportExcel() {
    const head = [
      "Date",
      "Section",
      "Cell No.",
      ...components.map((component) => component.name),
    ]
    const scoreColumnIndexes = components.map((_component, index) => index + 3)
    const exportLogoDataUrl = await loadExportLogoDataUrl()

    await downloadExcelTable({
      filename: `${site?.slug ?? "site"}-inspections.xlsx`,
      title: `${site?.name ?? "Site"} inspections`,
      head,
      body: exportRows.map((row) => [
        row.inspectionDate.slice(0, 10),
        row.sectionName,
        row.cellNumber,
        ...components.map((component) =>
          String(row.scoresByComponentId[component.id] ?? "")
        ),
      ]),
      scoreColumnIndexes,
      exportLogoDataUrl,
    })
  }

  if (isPending) {
    return <DashboardSkeleton />
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-medium">Reports & Exports</h1>
          <p className="text-muted-foreground">
            {site?.name ?? "Select a Site"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={handleExportCsv} type="button">
            Export CSV
          </Button>
          <Button onClick={handleExportExcel} type="button" variant="outline">
            Export Excel
          </Button>
          <Button onClick={handleExportPdf} type="button" variant="outline">
            Export PDF
          </Button>
        </div>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">Section Condition Counts</h2>
        <AnalyticsPivotTable rows={sectionPivot} sections={sections} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">Component Wear</h2>
        <ComponentWearChart rows={componentWear} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">Inspections</h2>
        <div className="flex flex-wrap gap-3">
          <Input
            aria-label="From Date"
            className="max-w-48"
            onChange={(event) => {
              setDateFrom(event.target.value)
            }}
            type="date"
            value={dateFrom}
          />
          <Input
            aria-label="To Date"
            className="max-w-48"
            onChange={(event) => {
              setDateTo(event.target.value)
            }}
            type="date"
            value={dateTo}
          />
        </div>
        <InspectionExportTable components={components} rows={exportRows} />
      </section>
    </div>
  )
}
