export const CONDITION_KEYS = [
  "severelyDamaged",
  "longTermReplacement",
  "monitor",
  "adequate",
  "notInspected",
] as const

export type ConditionKey = (typeof CONDITION_KEYS)[number]

export const CONDITION_LABELS: Record<ConditionKey, string> = {
  severelyDamaged: "Severely Damaged",
  longTermReplacement: "Long-term Replacement",
  monitor: "Condition to Be Monitored",
  adequate: "Condition Adequate",
  notInspected: "Not Inspected or Not Applicable",
}

/** RGB fill colors for PDF export (matches SCORE_COLOR_CLASSES). */
export const SCORE_FILL_COLORS: Record<number, [number, number, number]> = {
  1: [220, 38, 38],
  2: [249, 115, 22],
  3: [250, 204, 21],
  4: [22, 163, 74],
  5: [161, 161, 170],
  6: [161, 161, 170],
}

export function getScoreFillColor(
  score: number | null | undefined
): [number, number, number] {
  if (score === null || score === undefined) {
    return [226, 232, 240]
  }

  return SCORE_FILL_COLORS[score] ?? SCORE_FILL_COLORS[5]
}

/** Tailwind background + text classes for heat-map cells and table chips. */
export const SCORE_COLOR_CLASSES: Record<number, string> = {
  1: "bg-red-600 text-black",
  2: "bg-orange-500 text-black",
  3: "bg-yellow-400 text-black",
  4: "bg-green-600 text-black",
  5: "bg-zinc-400 text-black",
  6: "bg-zinc-400 text-black",
}

/** RGB text colors for PDF export (black on all scored cells). */
export const SCORE_TEXT_COLORS: Record<number, [number, number, number]> = {
  1: [0, 0, 0],
  2: [0, 0, 0],
  3: [0, 0, 0],
  4: [0, 0, 0],
  5: [0, 0, 0],
  6: [0, 0, 0],
}

const MISSING_SCORE_TEXT_COLOR: [number, number, number] = [100, 116, 139]

export function getConditionKey(score: number): ConditionKey {
  // Score 0 is the unset sentinel — not a damaging inspection result.
  if (score === 0) {
    return "notInspected"
  }

  if (score === 1) {
    return "severelyDamaged"
  }

  if (score === 2) {
    return "longTermReplacement"
  }

  if (score === 3) {
    return "monitor"
  }

  if (score === 4) {
    return "adequate"
  }

  return "notInspected"
}

export function getConditionLabel(score: number): string {
  return CONDITION_LABELS[getConditionKey(score)]
}

export function getScoreColorClass(score: number | null | undefined): string {
  if (score === null || score === undefined) {
    return "bg-muted text-muted-foreground"
  }

  return SCORE_COLOR_CLASSES[score] ?? SCORE_COLOR_CLASSES[5]
}

export function getScoreTextColor(
  score: number | null | undefined
): [number, number, number] {
  if (score === null || score === undefined) {
    return MISSING_SCORE_TEXT_COLOR
  }

  return SCORE_TEXT_COLORS[score] ?? SCORE_TEXT_COLORS[5]
}

export type InspectionScoreStyle = {
  className: string
  fillColor: [number, number, number]
  textColor: [number, number, number]
}

export type InspectionScoreCssProperties = {
  backgroundColor: string
  color: string
}

export function rgbToCss([red, green, blue]: [number, number, number]): string {
  return `rgb(${red}, ${green}, ${blue})`
}

/** Unified score styling for web classNames and export fill/text RGB. */
export function getInspectionScoreStyle(
  score: number | null | undefined
): InspectionScoreStyle {
  return {
    className: getScoreColorClass(score),
    fillColor: getScoreFillColor(score),
    textColor: getScoreTextColor(score),
  }
}

/** Inline CSS for score chips — always renders colors regardless of Tailwind purge. */
export function getInspectionScoreCssProperties(
  score: number | null | undefined
): InspectionScoreCssProperties {
  const { fillColor, textColor } = getInspectionScoreStyle(score)

  return {
    backgroundColor: rgbToCss(fillColor),
    color: rgbToCss(textColor),
  }
}

export function isDamagingScore(score: number): boolean {
  return score >= 1 && score <= 4
}
