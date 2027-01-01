import { AI_PROMPT_CATEGORY_COLORS, type AiSuggestedPrompt } from "@/components/ai/ai-suggested-prompts.ts"
import { cn } from "@repo/ui/lib/utils"

type AiPromptChipProps = {
  prompt: AiSuggestedPrompt
  onSelect: (query: string) => void
  className?: string
}

export function AiPromptChip({ prompt, onSelect, className }: AiPromptChipProps) {
  return (
    <button
      aria-label={prompt.label}
      className={cn(
        "bg-card hover:bg-muted/60 flex w-full items-start gap-2 rounded-lg border border-border/70 px-3 py-2 text-left transition-colors",
        className
      )}
      onClick={() => {
        onSelect(prompt.query)
      }}
      type="button"
    >
      <span
        aria-hidden="true"
        className="mt-1 size-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: AI_PROMPT_CATEGORY_COLORS[prompt.category] }}
      />
      <span className="min-w-0">
        <span className="block text-sm font-medium">{prompt.label}</span>
        <span className="text-muted-foreground font-mono mt-0.5 block text-xs leading-relaxed">
          {prompt.query}
        </span>
      </span>
    </button>
  )
}
