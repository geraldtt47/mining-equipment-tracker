import {
  CONDITION_LABELS,
  getInspectionScoreCssProperties,
} from "@repo/domain-inspections/services"
const LEGEND_ITEMS = [
  { score: 1, key: "severelyDamaged" as const },
  { score: 2, key: "longTermReplacement" as const },
  { score: 3, key: "monitor" as const },
  { score: 4, key: "adequate" as const },
  { score: 5, key: "notInspected" as const },
  { score: 6, key: "notInspected" as const, label: "Not Applicable (N/A)" },
] as const

export function ScoreLegend() {
  return (
    <div className="flex flex-wrap gap-3 text-sm">
      {LEGEND_ITEMS.map((item) => (
        <div
          className="flex items-center gap-2"
          key={`${item.score}-${item.key}`}
        >
          <span
            className="size-4 rounded-sm"
            style={getInspectionScoreCssProperties(item.score)}
          />
          <span>
            {item.score}
            {" · "}
            {"label" in item && item.label
              ? item.label
              : CONDITION_LABELS[item.key]}
          </span>
        </div>
      ))}
    </div>
  )
}
