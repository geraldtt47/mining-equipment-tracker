import { DEFAULT_COMPONENT_TEMPLATE_NAMES } from "../schemas/site"
import { parseCellTypeLabel, type CellType } from "../schemas/cell"

export type ParsedHeatMapCell = {
  sectionName: string
  cellNumber: string
  cellType: CellType
}

export type ParsedHeatMapScores = {
  sectionName: string
  cellNumber: string
  scoresByComponent: Record<string, number>
}

const SKIP_SECTION_LABELS = new Set(["", "section"])

/** Column indices for component scores in the reference heat-map CSV. */
const HEAT_MAP_SCORE_COLUMNS: Array<{
  componentName: string
  columnIndex: number
}> = [
  { componentName: "Disperser", columnIndex: 3 },
  { componentName: "Hood", columnIndex: 4 },
  { componentName: "Rotor", columnIndex: 5 },
  { componentName: "Draft tube", columnIndex: 6 },
  { componentName: "False bottom", columnIndex: 7 },
  { componentName: "Air pipe", columnIndex: 8 },
  { componentName: "Bearing", columnIndex: 9 },
  { componentName: "V-belts", columnIndex: 10 },
  { componentName: "Motor Pulley", columnIndex: 11 },
  { componentName: "Mechanism frame", columnIndex: 12 },
  { componentName: "Stand pipe", columnIndex: 13 },
  { componentName: "Stator", columnIndex: 14 },
]

function parseScoreValue(rawValue: string | undefined): number | null {
  const trimmed = (rawValue ?? "").trim()
  if (trimmed.length === 0) {
    return null
  }

  const score = Number.parseInt(trimmed, 10)
  if (!Number.isFinite(score) || score < 1 || score > 6) {
    return null
  }

  return score
}

export function parseHeatMapCsv(csvText: string): ParsedHeatMapCell[] {
  const cellsByKey = new Map<string, ParsedHeatMapCell>()

  for (const rawLine of csvText.split(/\r?\n/)) {
    const columns = rawLine.split(",")
    const sectionName = (columns[0] ?? "").trim()
    const cellNumber = (columns[1] ?? "").trim()
    const [, , cellTypeLabel] = columns

    if (
      SKIP_SECTION_LABELS.has(sectionName.toLowerCase()) ||
      cellNumber.length === 0
    ) {
      continue
    }

    const dedupeKey = `${sectionName.toLowerCase()}|${cellNumber.toLowerCase()}`

    if (cellsByKey.has(dedupeKey)) {
      continue
    }

    cellsByKey.set(dedupeKey, {
      sectionName,
      cellNumber,
      cellType: parseCellTypeLabel(cellTypeLabel),
    })
  }

  return [...cellsByKey.values()]
}

export function parseHeatMapScoresCsv(csvText: string): ParsedHeatMapScores[] {
  const scoresByKey = new Map<string, ParsedHeatMapScores>()

  for (const rawLine of csvText.split(/\r?\n/)) {
    const columns = rawLine.split(",")
    const sectionName = (columns[0] ?? "").trim()
    const cellNumber = (columns[1] ?? "").trim()

    if (
      SKIP_SECTION_LABELS.has(sectionName.toLowerCase()) ||
      cellNumber.length === 0
    ) {
      continue
    }

    const scoresByComponent: Record<string, number> = {}

    for (const column of HEAT_MAP_SCORE_COLUMNS) {
      const score = parseScoreValue(columns[column.columnIndex])
      if (score !== null && score !== undefined) {
        scoresByComponent[column.componentName] = score
      }
    }

    if (Object.keys(scoresByComponent).length === 0) {
      continue
    }

    // Last row wins for duplicate cell numbers in the reference CSV.
    scoresByKey.set(cellNumber.toLowerCase(), {
      sectionName,
      cellNumber,
      scoresByComponent,
    })
  }

  return [...scoresByKey.values()]
}

export function buildInspectionScoresLookup(
  parsedRows: ParsedHeatMapScores[]
): Map<string, Record<string, number>> {
  const lookup = new Map<string, Record<string, number>>()

  for (const row of parsedRows) {
    lookup.set(row.cellNumber.toLowerCase(), row.scoresByComponent)
  }

  return lookup
}

export function fillMissingComponentScores(
  partialScores: Record<string, number>,
  seed: number
): Record<string, number> {
  const filled: Record<string, number> = { ...partialScores }

  for (const [
    componentIndex,
    componentName,
  ] of DEFAULT_COMPONENT_TEMPLATE_NAMES.entries()) {
    if (filled[componentName] !== null && filled[componentName] !== undefined) {
      continue
    }

    const value = (seed * 9301 + componentIndex * 49297) % 233280
    const normalized = value / 233280

    if (normalized < 0.08) {
      filled[componentName] = 1
    } else if (normalized < 0.18) {
      filled[componentName] = 2
    } else if (normalized < 0.45) {
      filled[componentName] = 3
    } else if (normalized < 0.8) {
      filled[componentName] = 4
    } else {
      filled[componentName] = 5
    }
  }

  return filled
}
