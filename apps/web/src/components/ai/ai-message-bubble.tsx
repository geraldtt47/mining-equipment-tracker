import { Bot, User } from "lucide-react"

import { cn } from "@repo/ui/lib/utils"

export type AiMessageRole = "user" | "assistant"

type AiMessageBubbleProps = {
  role: AiMessageRole
  content: string
  isPending?: boolean
}

export function AiMessageBubble({ role, content, isPending = false }: AiMessageBubbleProps) {
  const isUser = role === "user"

  return (
    <div
      className={cn("flex gap-3", isUser ? "flex-row-reverse" : "flex-row")}
    >
      <div
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full border",
          isUser ? "bg-muted" : "bg-primary/10 text-primary"
        )}
      >
        {isUser ? <User className="size-4" /> : <Bot className="size-4" />}
      </div>
      <div
        className={cn(
          "max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed",
          isUser ? "bg-muted" : "bg-card border border-border/70"
        )}
      >
        <p className="text-muted-foreground mb-1 text-xs font-medium">
          {isUser ? "You" : "ConMon AI"}
        </p>
        <p className="whitespace-pre-wrap">
          {isPending ? "Analyzing…" : content}
        </p>
      </div>
    </div>
  )
}
