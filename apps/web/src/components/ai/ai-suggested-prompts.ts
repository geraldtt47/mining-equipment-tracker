export type AiPromptCategory = "critical" | "trends" | "semantic"

export type AiSuggestedPrompt = {
  id: string
  label: string
  query: string
  category: AiPromptCategory
}

export const AI_PROMPT_CATEGORY_COLORS: Record<AiPromptCategory, string> = {
  critical: "rgb(220, 38, 38)",
  trends: "hsl(var(--primary))",
  semantic: "hsl(var(--muted-foreground))",
}

export const AI_SUGGESTED_PROMPTS: AiSuggestedPrompt[] = [
  {
    id: "critical-rotor",
    label: "Critical rotor count",
    query: "How many critical rotor inspections were logged last month?",
    category: "critical",
  },
  {
    id: "disperser-damage",
    label: "Disperser damage",
    query: "Which cells have severely damaged dispersers?",
    category: "critical",
  },
  {
    id: "damage-patterns",
    label: "Damage patterns",
    query: "What damage patterns appeared in score 1–2 inspections?",
    category: "semantic",
  },
  {
    id: "wear-trends",
    label: "Wear trends",
    query: "Show component wear trends for this quarter",
    category: "trends",
  },
  {
    id: "section-compare",
    label: "Section comparison",
    query: "Compare inspection counts between sections",
    category: "trends",
  },
]

export const AI_PREVIEW_MESSAGES = [
  {
    id: "preview-user",
    role: "user" as const,
    content: "How many critical rotor inspections were logged last month?",
  },
  {
    id: "preview-assistant",
    role: "assistant" as const,
    content:
      "Across Valterra Plant, 14 submitted inspections flagged rotor scores of 1–2 last month. Flotation Bank A accounted for 9 cases (cells 438FT01-1 and 438FT03), with the remainder in Bank B.",
  },
]
