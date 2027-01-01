import { useState } from "react"
import { toast } from "@/lib/toast.ts"

import { ListSkeleton } from "@/components/skeletons/list-skeleton.tsx"
import { Switch } from "@repo/ui/components/switch"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@repo/ui/components/tabs"
import { Field, FieldLabel } from "@repo/ui/components/field"
import { useSitesQuery } from "@repo/domain-hierarchy/api"
import {
  useNotificationSettingsQuery,
  useUpdateNotificationSettingsMutation,
} from "@repo/domain-users/api"
import { HeadlessApiError } from "@repo/shared/http"

export function AdminNotificationsPage() {
  const { data: sites = [], isPending } = useSitesQuery()
  const firstSiteId = sites[0]?.id
  const [activeSiteId, setActiveSiteId] = useState<string | undefined>()
  const selectedSiteId = activeSiteId ?? firstSiteId

  if (isPending) {
    return <ListSkeleton rowCount={5} />
  }

  if (!selectedSiteId) {
    return (
      <p className="text-muted-foreground">
        Create a mining site before configuring alerts.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-medium">Notification Settings</h1>
        <p className="text-muted-foreground">Email rules are per site.</p>
      </div>
      <Tabs
        className="gap-6"
        onValueChange={setActiveSiteId}
        orientation="vertical"
        value={selectedSiteId}
      >
        <TabsList className="max-h-[min(24rem,calc(100vh-12rem))] shrink-0 overflow-y-auto">
          {sites.map((site) => (
            <TabsTrigger
              className="h-9 flex-none"
              key={site.id}
              value={site.id}
            >
              {site.name}
            </TabsTrigger>
          ))}
        </TabsList>
        {sites.map((site) => (
          <TabsContent key={site.id} value={site.id}>
            <SiteNotificationForm siteId={site.id} />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}

function SiteNotificationForm({ siteId }: { siteId: string }) {
  const { data: settings, isPending } = useNotificationSettingsQuery(siteId)
  const updateMutation = useUpdateNotificationSettingsMutation(siteId)

  async function toggleRule(
    field: "criticalInspection" | "breakdownSubmitted" | "everyInspection",
    value: boolean
  ) {
    try {
      await updateMutation.mutateAsync({ [field]: value })
      toast.success("Notification rules saved.")
    } catch (error) {
      const message =
        error instanceof HeadlessApiError
          ? error.message
          : "Could not save notification rules"
      toast.error(message)
    }
  }

  if (isPending || !settings) {
    return <ListSkeleton rowCount={3} />
  }

  return (
    <div className="flex max-w-lg flex-col gap-4">
      <Field orientation="horizontal">
        <FieldLabel htmlFor={`${siteId}-critical`}>
          Critical Inspection (Score 1–2)
        </FieldLabel>
        <Switch
          checked={settings.criticalInspection}
          disabled={updateMutation.isPending}
          id={`${siteId}-critical`}
          onCheckedChange={(checked) => {
            void toggleRule("criticalInspection", checked)
          }}
        />
      </Field>
      <Field orientation="horizontal">
        <FieldLabel htmlFor={`${siteId}-breakdown`}>
          Breakdown Submitted
        </FieldLabel>
        <Switch
          checked={settings.breakdownSubmitted}
          disabled={updateMutation.isPending}
          id={`${siteId}-breakdown`}
          onCheckedChange={(checked) => {
            void toggleRule("breakdownSubmitted", checked)
          }}
        />
      </Field>
      <Field orientation="horizontal">
        <FieldLabel htmlFor={`${siteId}-every`}>
          Every Inspection Submitted
        </FieldLabel>
        <Switch
          checked={settings.everyInspection}
          disabled={updateMutation.isPending}
          id={`${siteId}-every`}
          onCheckedChange={(checked) => {
            void toggleRule("everyInspection", checked)
          }}
        />
      </Field>
    </div>
  )
}
