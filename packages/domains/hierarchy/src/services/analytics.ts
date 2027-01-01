import {
  getConditionKey,
  isDamagingScore,
  type ConditionKey,
} from "@repo/domain-inspections/services"

export type AnalyticsInspection = {
  id: string
  cellId: string
  inspectionDate: string
  status: "DRAFT" | "SUBMITTED"
}

export type AnalyticsInspectionItem = {
  inspectionId: string
  componentId: string
  score: number
}

export type AnalyticsSection = {
  id: string
  name: string
  sortOrder: number
}

export type AnalyticsCell = {
  id: string
  sectionId: string
  cellNumber: string
}

export type AnalyticsComponent = {
  id: string
  name: string
  sortOrder: number
}

export type HeatMapCell = {
  cellId: string
  cellNumber: string
  sectionId: string
  inspectionId: string | null
  lastInspectionDate: string | null
  worstScore: number | null
}

export type SectionPivotRow = {
  conditionKey: ConditionKey
  label: string
  sectionCounts: Record<string, number>
  grandTotal: number
}

export type ComponentWearRow = {
  componentId: string
  componentName: string
  conditionCounts: Record<ConditionKey, number>
}

export type SiteKpis = {
  plantHealthPercent: number
  criticalAlertCount: number
  shiftCompletionPercent: number
  inspectedCellCount: number
  totalCellCount: number
}

/**
 * Lowest damaging score (1–4). Scores 5/6 are ignored so N/A does not
 * hide real damage. Empty or all-N/A items return 5.
 */
export function getWorstScore(items: Array<{ score: number }>): number | null {
  if (items.length === 0) {
    return null
  }

  const damagingScores = items
    .map((item) => item.score)
    .filter((score) => isDamagingScore(score))

  if (damagingScores.length === 0) {
    return 5
  }

  return Math.min(...damagingScores)
}

export function getLatestSubmittedInspectionPerCell(
  inspections: AnalyticsInspection[]
): Map<string, AnalyticsInspection> {
  const latestByCellId = new Map<string, AnalyticsInspection>()

  for (const inspection of inspections) {
    if (inspection.status !== "SUBMITTED") {
      continue
    }

    const current = latestByCellId.get(inspection.cellId)

    if (!current || inspection.inspectionDate > current.inspectionDate) {
      latestByCellId.set(inspection.cellId, inspection)
    }
  }

  return latestByCellId
}

export function buildHeatMapCells(input: {
  cells: AnalyticsCell[]
  inspections: AnalyticsInspection[]
  items: AnalyticsInspectionItem[]
}): HeatMapCell[] {
  const latestByCellId = getLatestSubmittedInspectionPerCell(input.inspections)
  const itemsByInspectionId = groupItemsByInspectionId(input.items)

  return input.cells.map((cell) => {
    const latest = latestByCellId.get(cell.id)

    if (!latest) {
      return {
        cellId: cell.id,
        cellNumber: cell.cellNumber,
        sectionId: cell.sectionId,
        inspectionId: null,
        lastInspectionDate: null,
        worstScore: null,
      }
    }

    return {
      cellId: cell.id,
      cellNumber: cell.cellNumber,
      sectionId: cell.sectionId,
      inspectionId: latest.id,
      lastInspectionDate: latest.inspectionDate,
      worstScore: getWorstScore(itemsByInspectionId.get(latest.id) ?? []),
    }
  })
}

export function buildSectionPivot(input: {
  sections: AnalyticsSection[]
  cells: AnalyticsCell[]
  inspections: AnalyticsInspection[]
  items: AnalyticsInspectionItem[]
}): SectionPivotRow[] {
  const latestByCellId = getLatestSubmittedInspectionPerCell(input.inspections)
  const itemsByInspectionId = groupItemsByInspectionId(input.items)
  const sectionIdByCellId = new Map(
    input.cells.map((cell) => [cell.id, cell.sectionId])
  )
  const orderedSections = [...input.sections].sort(
    (left, right) => left.sortOrder - right.sortOrder
  )
  const emptyCounts = Object.fromEntries(
    orderedSections.map((section) => [section.id, 0])
  ) as Record<string, number>

  const rows: SectionPivotRow[] = [
    {
      conditionKey: "adequate",
      label: "Condition Adequate",
      sectionCounts: { ...emptyCounts },
      grandTotal: 0,
    },
    {
      conditionKey: "monitor",
      label: "Condition to Be Monitored",
      sectionCounts: { ...emptyCounts },
      grandTotal: 0,
    },
    {
      conditionKey: "notInspected",
      label: "Not Inspected or Not Applicable",
      sectionCounts: { ...emptyCounts },
      grandTotal: 0,
    },
    {
      conditionKey: "severelyDamaged",
      label: "Severely Damaged",
      sectionCounts: { ...emptyCounts },
      grandTotal: 0,
    },
    {
      conditionKey: "longTermReplacement",
      label: "Long-term Replacement",
      sectionCounts: { ...emptyCounts },
      grandTotal: 0,
    },
  ]
  const rowByKey = new Map(rows.map((row) => [row.conditionKey, row]))

  for (const [cellId, inspection] of latestByCellId) {
    const sectionId = sectionIdByCellId.get(cellId)

    if (!sectionId) {
      continue
    }

    for (const item of itemsByInspectionId.get(inspection.id) ?? []) {
      const row = rowByKey.get(getConditionKey(item.score))

      if (!row) {
        continue
      }

      row.sectionCounts[sectionId] = (row.sectionCounts[sectionId] ?? 0) + 1
      row.grandTotal += 1
    }
  }

  return rows
}

export function buildComponentWearPivot(input: {
  components: AnalyticsComponent[]
  inspections: AnalyticsInspection[]
  items: AnalyticsInspectionItem[]
}): ComponentWearRow[] {
  const latestByCellId = getLatestSubmittedInspectionPerCell(input.inspections)
  const latestInspectionIds = new Set(
    [...latestByCellId.values()].map((inspection) => inspection.id)
  )
  const emptyCounts: Record<ConditionKey, number> = {
    severelyDamaged: 0,
    longTermReplacement: 0,
    monitor: 0,
    adequate: 0,
    notInspected: 0,
  }

  const rows = [...input.components]
    .sort((left, right) => left.sortOrder - right.sortOrder)
    .map((component) => ({
      componentId: component.id,
      componentName: component.name,
      conditionCounts: { ...emptyCounts },
    }))
  const rowByComponentId = new Map(rows.map((row) => [row.componentId, row]))

  for (const item of input.items) {
    if (!latestInspectionIds.has(item.inspectionId)) {
      continue
    }

    const row = rowByComponentId.get(item.componentId)

    if (!row) {
      continue
    }

    const conditionKey = getConditionKey(item.score)
    row.conditionCounts[conditionKey] += 1
  }

  return rows
}

export function computeSiteKpis(input: {
  cells: AnalyticsCell[]
  inspections: AnalyticsInspection[]
  items: AnalyticsInspectionItem[]
}): SiteKpis {
  const heatMapCells = buildHeatMapCells(input)
  const totalCellCount = heatMapCells.length
  const inspected = heatMapCells.filter(
    (cell) => cell.worstScore !== null && cell.worstScore !== undefined
  )
  const healthy = inspected.filter((cell) => (cell.worstScore ?? 5) >= 3)
  const criticalAlertCount = inspected.filter(
    (cell) => (cell.worstScore ?? 5) <= 2
  ).length

  return {
    plantHealthPercent: percent(healthy.length, inspected.length),
    criticalAlertCount,
    shiftCompletionPercent: percent(inspected.length, totalCellCount),
    inspectedCellCount: inspected.length,
    totalCellCount,
  }
}

function percent(numerator: number, denominator: number): number {
  if (denominator === 0) {
    return 0
  }

  return Math.round((numerator / denominator) * 100)
}

function groupItemsByInspectionId(
  items: AnalyticsInspectionItem[]
): Map<string, AnalyticsInspectionItem[]> {
  const grouped = new Map<string, AnalyticsInspectionItem[]>()

  for (const item of items) {
    const existing = grouped.get(item.inspectionId) ?? []
    existing.push(item)
    grouped.set(item.inspectionId, existing)
  }

  return grouped
}
