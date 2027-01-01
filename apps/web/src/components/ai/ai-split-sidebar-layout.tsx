import { AiAnalysisHeader } from "@/components/ai/ai-analysis-header.tsx"
import { AiComposer } from "@/components/ai/ai-composer.tsx"
import { AiMessageBubble } from "@/components/ai/ai-message-bubble.tsx"
import { AiPromptChip } from "@/components/ai/ai-prompt-chip.tsx"
import {
  AiScopeFilters,
  type AiScopeFilterValues,
} from "@/components/ai/ai-scope-filters.tsx"
import { AI_SUGGESTED_PROMPTS } from "@/components/ai/ai-suggested-prompts.ts"
import type { SectionDto } from "@repo/domain-hierarchy/schemas"

export type AiChatMessage = {
  id: string
  role: "user" | "assistant"
  content: string
}

type AiSplitSidebarLayoutProps = {
  siteName: string
  sections: SectionDto[]
  scopeValues: AiScopeFilterValues
  onScopeChange: (values: AiScopeFilterValues) => void
  messages: AiChatMessage[]
  query: string
  onQueryChange: (value: string) => void
  onSubmit: () => void
  isPending?: boolean
}

function AiConversationThread({
  messages,
  isPending = false,
}: {
  messages: AiChatMessage[]
  isPending?: boolean
}) {
  if (messages.length === 0 && !isPending) {
    return (
      <p className="text-sm text-muted-foreground">
        Select a suggested question from the sidebar, or type your own query
        below.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {messages.map((message) => (
        <AiMessageBubble
          content={message.content}
          key={message.id}
          role={message.role}
        />
      ))}
      {isPending ? (
        <AiMessageBubble content="" isPending role="assistant" />
      ) : null}
    </div>
  )
}

export function AiSplitSidebarLayout({
  siteName,
  sections,
  scopeValues,
  onScopeChange,
  messages,
  query,
  onQueryChange,
  onSubmit,
  isPending = false,
}: AiSplitSidebarLayoutProps) {
  return (
    <div className="flex min-h-0 flex-col gap-4 lg:h-[calc(100dvh-8rem)]">
      <AiAnalysisHeader siteName={siteName} />

      <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[minmax(0,280px)_minmax(0,1fr)]">
        <section className="order-2 flex flex-col gap-4 rounded-xl border border-border/70 bg-card p-4 lg:order-1 lg:overflow-y-auto">
          <div>
            <p className="text-sm font-medium">Query scope</p>
            <p className="text-xs text-muted-foreground">
              Limit analysis to a date range or section.
            </p>
          </div>
          <AiScopeFilters
            layout="sidebar"
            onChange={onScopeChange}
            sections={sections}
            values={scopeValues}
          />
          <div className="space-y-2">
            <p className="text-sm font-medium">Suggested questions</p>
            <div className="flex flex-col gap-2 lg:max-h-none">
              {AI_SUGGESTED_PROMPTS.map((prompt) => (
                <AiPromptChip
                  key={prompt.id}
                  onSelect={onQueryChange}
                  prompt={prompt}
                />
              ))}
            </div>
          </div>
        </section>

        <section className="order-1 flex min-h-[min(70dvh,640px)] min-w-0 flex-col rounded-xl border border-border/70 bg-card lg:order-2 lg:min-h-0">
          <div className="min-h-0 flex-1 overflow-y-auto p-4 md:p-5">
            <AiConversationThread isPending={isPending} messages={messages} />
          </div>
          <div className="border-t border-border/70 p-4">
            <AiComposer
              isPending={isPending}
              onChange={onQueryChange}
              onSubmit={onSubmit}
              value={query}
            />
          </div>
        </section>
      </div>
    </div>
  )
}
