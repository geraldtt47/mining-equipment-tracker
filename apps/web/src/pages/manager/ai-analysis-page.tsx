import { useState } from "react"
import { toast } from "@/lib/toast.ts"

import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@repo/ui/components/alert"
import { Button } from "@repo/ui/components/button"

import {
  AiSplitSidebarLayout,
  type AiChatMessage,
} from "@/components/ai/ai-split-sidebar-layout.tsx"
import type { AiScopeFilterValues } from "@/components/ai/ai-scope-filters.tsx"
import { LinkButton } from "@/components/link-button.tsx"
import { DashboardSkeleton } from "@/components/skeletons/dashboard-skeleton.tsx"
import { useActiveSiteId } from "@/lib/analytics/use-active-site-id.ts"
import {
  useAiQueryMutation,
  useAiSettingsQuery,
} from "@repo/domain-ai-analysis/api"
import type { AiQueryResponseDto } from "@repo/domain-ai-analysis/schemas"
import { useSectionsQuery, useSiteQuery } from "@repo/domain-hierarchy/api"
import { HeadlessApiError } from "@repo/shared/http"

function getSettingsErrorMessage(error: unknown): string {
  if (error instanceof HeadlessApiError) {
    return error.message
  }

  if (error instanceof Error && error.message.length > 0) {
    return error.message
  }

  return "Check that the API is running and database migrations are applied."
}

export function ManagerAiAnalysisPage() {
  const siteId = useActiveSiteId()
  const { data: site } = useSiteQuery(siteId)
  const {
    data: aiPayload,
    isPending: settingsPending,
    isError: settingsError,
    error: settingsQueryError,
    refetch: refetchSettings,
  } = useAiSettingsQuery()
  const settings = aiPayload?.settings
  const { data: sections = [] } = useSectionsQuery(siteId)
  const queryMutation = useAiQueryMutation()

  const [messages, setMessages] = useState<AiChatMessage[]>([])
  const [query, setQuery] = useState("")
  const [scopeValues, setScopeValues] = useState<AiScopeFilterValues>({
    dateFrom: "",
    dateTo: "",
    sectionId: "all",
  })

  if (settingsPending) {
    return <DashboardSkeleton />
  }

  if (settingsError) {
    return (
      <div className="flex max-w-xl flex-col gap-4">
        <h1 className="text-2xl font-medium">AI Analysis</h1>
        <Alert variant="destructive">
          <AlertTitle>Could not load AI settings</AlertTitle>
          <AlertDescription>
            {getSettingsErrorMessage(settingsQueryError)}
          </AlertDescription>
          <AlertAction>
            <Button
              onClick={() => void refetchSettings()}
              size="sm"
              type="button"
              variant="outline"
            >
              Retry
            </Button>
          </AlertAction>
        </Alert>
      </div>
    )
  }

  if (!settings?.aiEnabled) {
    return (
      <div className="flex max-w-xl flex-col gap-4">
        <h1 className="text-2xl font-medium">AI Analysis</h1>
        <p className="text-muted-foreground">
          Activate AI in settings to enable natural-language inspection
          analysis.
        </p>
        <LinkButton className="w-fit" to="/admin/ai">
          Open AI Settings
        </LinkButton>
      </div>
    )
  }

  async function handleSubmit() {
    const trimmedQuery = query.trim()
    if (!trimmedQuery) {
      return
    }

    const userMessage: AiChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmedQuery,
    }
    setMessages((current) => [...current, userMessage])
    setQuery("")

    try {
      const response: AiQueryResponseDto = await queryMutation.mutateAsync({
        query: trimmedQuery,
        dateFrom: scopeValues.dateFrom || undefined,
        dateTo: scopeValues.dateTo || undefined,
        sectionId:
          scopeValues.sectionId === "all" ? undefined : scopeValues.sectionId,
      })

      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: response.answer,
        },
      ])
    } catch (error) {
      const message =
        error instanceof HeadlessApiError ? error.message : "AI query failed"
      toast.error(message)
    }
  }

  return (
    <AiSplitSidebarLayout
      isPending={queryMutation.isPending}
      messages={messages}
      onQueryChange={setQuery}
      onScopeChange={setScopeValues}
      onSubmit={() => {
        void handleSubmit()
      }}
      query={query}
      scopeValues={scopeValues}
      sections={sections}
      siteName={site?.name ?? "Active site"}
    />
  )
}
