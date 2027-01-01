import { cn } from "@repo/ui/lib/utils"
import { getInspectionScoreCssProperties } from "@repo/domain-inspections/services"

// tailwind source: bg-red-600 bg-orange-500 bg-yellow-400 bg-green-600 bg-zinc-400 text-black

type ScoreCellProps = {
  score: number | null | undefined
  className?: string
  children?: React.ReactNode
}

export function ScoreCell({ score, className, children }: ScoreCellProps) {
  return (
    <span
      className={cn(
        "inline-block min-w-8 rounded px-2 py-1 text-center text-sm font-medium",
        className
      )}
      style={getInspectionScoreCssProperties(score)}
    >
      {children ?? score ?? "—"}
    </span>
  )
}
