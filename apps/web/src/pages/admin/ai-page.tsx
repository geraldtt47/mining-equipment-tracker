import { useState } from "react"
import { Link } from "react-router-dom"
import { toast } from "@/lib/toast.ts"

import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@repo/ui/components/alert"
import { Badge } from "@repo/ui/components/badge"
import { Button } from "@repo/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/card"
import { Field, FieldLabel } from "@repo/ui/components/field"
import { Input } from "@repo/ui/components/input"
import { Progress } from "@repo/ui/components/progress"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select"
import { DashboardSkeleton } from "@/components/skeletons/dashboard-skeleton.tsx"
import { Switch } from "@repo/ui/components/switch"
import {
  useAiActivateMutation,
  useAiSettingsQuery,
  useUpdateAiSettingsMutation,
} from "@repo/domain-ai-analysis/api"
import { isVectorizationBusy } from "@repo/domain-ai-analysis/services"
import { HeadlessApiError } from "@repo/shared/http"

function statusBadgeVariant(
  status: string
): "default" | "secondary" | "destructive" | "outline" {
  if (status === "PROCESSING") {
    return "default"
  }
  if (status === "QUEUED") {
    return "secondary"
  }
  if (status === "COMPLETED") {
    return "outline"
  }
  return "outline"
}

function getSettingsErrorMessage(error: unknown): string {
  if (error instanceof HeadlessApiError) {
    return error.message
  }

  if (error instanceof Error && error.message.length > 0) {
    return error.message
  }

  return "Check that the API is running and database migrations are applied."
}

export function AdminAiPage() {
  const {
    data: aiPayload,
    isPending,
    isError,
    error,
    refetch,
  } = useAiSettingsQuery({ pollWhileBusy: true })
  const activateMutation = useAiActivateMutation()
  const updateMutation = useUpdateAiSettingsMutation()
  const [scheduledAt, setScheduledAt] = useState("")

  const settings = aiPayload?.settings
  const allowedModels = aiPayload?.allowedAnalysisModels ?? []

  if (isPending) {
    return <DashboardSkeleton />
  }

  if (isError) {
    return (
      <div className="flex max-w-2xl flex-col gap-4">
        <h1 className="text-2xl font-medium">AI Activation</h1>
        <Alert variant="destructive">
          <AlertTitle>Could not load AI settings</AlertTitle>
          <AlertDescription>{getSettingsErrorMessage(error)}</AlertDescription>
          <AlertAction>
            <Button
              onClick={() => void refetch()}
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

  if (!settings) {
    return <p className="text-muted-foreground">AI settings are unavailable.</p>
  }

  const busy = isVectorizationBusy(settings.vectorizationStatus)
  const progressTotal = settings.vectorizationTotal ?? 0
  const progressValue =
    progressTotal > 0
      ? Math.round((settings.vectorizationDone / progressTotal) * 100)
      : 0

  async function handleActivateNow() {
    try {
      await activateMutation.mutateAsync({ mode: "now" })
      toast.success("Vectorization queued")
    } catch (activateError) {
      const message =
        activateError instanceof HeadlessApiError
          ? activateError.message
          : "Failed to activate AI"
      toast.error(message)
    }
  }

  async function handleSchedule() {
    if (!scheduledAt) {
      toast.error("Choose a schedule date and time")
      return
    }

    try {
      await updateMutation.mutateAsync({
        scheduledAt: new Date(scheduledAt).toISOString(),
      })
      await activateMutation.mutateAsync({
        mode: "schedule",
        scheduledAt: new Date(scheduledAt).toISOString(),
      })
      toast.success("Vectorization scheduled")
    } catch (scheduleError) {
      const message =
        scheduleError instanceof HeadlessApiError
          ? scheduleError.message
          : "Failed to schedule AI"
      toast.error(message)
    }
  }

  async function handleToggleAiEnabled(enabled: boolean) {
    try {
      await updateMutation.mutateAsync({ aiEnabled: enabled })
      toast.success(enabled ? "AI Analysis enabled" : "AI Analysis disabled")
    } catch (toggleError) {
      const message =
        toggleError instanceof HeadlessApiError
          ? toggleError.message
          : "Could not update AI"
      toast.error(message)
    }
  }

  async function handleModelChange(model: string) {
    try {
      await updateMutation.mutateAsync({ analysisModel: model })
      toast.success("Analysis model updated")
    } catch (modelError) {
      const message =
        modelError instanceof HeadlessApiError
          ? modelError.message
          : "Could not update model"
      toast.error(message)
    }
  }

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-medium">AI Activation</h1>
        <p className="text-muted-foreground">
          AI Analysis is enabled by default. Vectorize submitted inspections so
          managers can query inspection history in natural language.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Status</CardTitle>
          <CardDescription>
            {settings.aiEnabled
              ? "Managers can use AI Analysis when embeddings are available."
              : "AI Analysis is disabled for managers."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <Badge variant={settings.aiEnabled ? "default" : "secondary"}>
              {settings.aiEnabled ? "Enabled" : "Disabled"}
            </Badge>
            <Badge variant={statusBadgeVariant(settings.vectorizationStatus)}>
              {settings.vectorizationStatus}
            </Badge>
            {settings.lastVectorizedAt ? (
              <span className="text-sm text-muted-foreground">
                Last run: {new Date(settings.lastVectorizedAt).toLocaleString()}
              </span>
            ) : null}
          </div>

          <div className="flex items-center justify-between gap-4 rounded-lg border p-4">
            <div>
              <p className="font-medium">Enable AI Analysis</p>
              <p className="text-sm text-muted-foreground">
                Turn off to hide AI from manager navigation and block queries.
              </p>
            </div>
            <Switch
              checked={settings.aiEnabled}
              disabled={busy || updateMutation.isPending}
              onCheckedChange={(checked) => void handleToggleAiEnabled(checked)}
            />
          </div>

          {busy && progressTotal > 0 ? (
            <div className="flex flex-col gap-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">
                  Vectorizing Inspections
                </span>
                <span>
                  {settings.vectorizationDone} / {progressTotal}
                </span>
              </div>
              <Progress value={progressValue} />
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Analysis Model</CardTitle>
          <CardDescription>
            Default is gpt-5-nano. Choose a model allowed in server
            configuration.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Field>
            <FieldLabel>Model</FieldLabel>
            <Select
              disabled={busy || updateMutation.isPending}
              onValueChange={(value) => void handleModelChange(value)}
              value={settings.analysisModel}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select Model" />
              </SelectTrigger>
              <SelectContent>
                {allowedModels.map((model) => (
                  <SelectItem key={model} value={model}>
                    {model}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <p className="mt-2 text-sm text-muted-foreground">
            Embedding model: {settings.embeddingModel}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Vectorize</CardTitle>
          <CardDescription>
            Backfill embeddings for all submitted inspections missing vectors.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Button
            className="w-fit"
            disabled={busy || activateMutation.isPending}
            onClick={() => void handleActivateNow()}
            type="button"
          >
            Run Now
          </Button>

          <Field>
            <FieldLabel htmlFor="ai-schedule">Schedule Off-Peak Run</FieldLabel>
            <div className="flex flex-wrap gap-2">
              <Input
                className="max-w-sm"
                disabled={busy}
                id="ai-schedule"
                onChange={(event) => setScheduledAt(event.target.value)}
                type="datetime-local"
                value={scheduledAt}
              />
              <Button
                disabled={busy || activateMutation.isPending}
                onClick={() => void handleSchedule()}
                type="button"
                variant="outline"
              >
                Schedule
              </Button>
            </div>
          </Field>

          {settings.scheduledAt ? (
            <p className="text-sm text-muted-foreground">
              Scheduled for {new Date(settings.scheduledAt).toLocaleString()}
            </p>
          ) : null}
        </CardContent>
      </Card>

      {settings.aiEnabled ? (
        <p className="text-sm text-muted-foreground">
          Managers can open{" "}
          <Link className="text-foreground underline" to="/manager/ai">
            AI Analysis
          </Link>{" "}
          from the sidebar.
        </p>
      ) : null}
    </div>
  )
}
