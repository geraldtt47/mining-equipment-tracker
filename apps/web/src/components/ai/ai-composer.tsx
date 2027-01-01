import type { KeyboardEvent } from "react"
import { Send } from "lucide-react"

import { Button } from "@repo/ui/components/button"
import { Textarea } from "@repo/ui/components/textarea"

type AiComposerProps = {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  isPending?: boolean
  placeholder?: string
  className?: string
}

export function AiComposer({
  value,
  onChange,
  onSubmit,
  isPending = false,
  placeholder = "Ask about inspection trends, critical components, or damage patterns…",
  className,
}: AiComposerProps) {
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault()
      if (!isPending && value.trim().length > 0) {
        onSubmit()
      }
    }
  }

  return (
    <div className={className}>
      <div className="bg-card flex items-end gap-2 rounded-xl border border-border/70 p-2 shadow-sm">
        <Textarea
          className="max-h-40 min-h-12 flex-1 resize-none border-0 bg-transparent shadow-none focus-visible:ring-0"
          disabled={isPending}
          onChange={(event) => {
            onChange(event.target.value)
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          value={value}
        />
        <Button
          aria-label="Send message"
          disabled={isPending || value.trim().length === 0}
          onClick={onSubmit}
          size="icon"
          type="button"
        >
          <Send className="size-4" />
        </Button>
      </div>
      <p className="text-muted-foreground mt-2 text-xs">Press Enter to send, Shift+Enter for a new line.</p>
    </div>
  )
}
