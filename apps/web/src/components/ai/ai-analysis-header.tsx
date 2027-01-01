type AiAnalysisHeaderProps = {
  siteName?: string
  subtitle?: string
}

export function AiAnalysisHeader({
  siteName,
  subtitle = "Ask questions about submitted inspections using aggregates and semantic search.",
}: AiAnalysisHeaderProps) {
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-medium">AI Analysis</h1>
        {siteName ? (
          <span className="text-muted-foreground text-sm">· {siteName}</span>
        ) : null}
      </div>
      <p className="text-muted-foreground max-w-2xl text-sm">{subtitle}</p>
    </div>
  )
}
