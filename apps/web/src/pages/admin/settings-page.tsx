import { useRef, useState } from "react"

import { LinkButton } from "@/components/link-button.tsx"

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

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select"

import { Switch } from "@repo/ui/components/switch"

import { Separator } from "@repo/ui/components/separator"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@repo/ui/components/tabs"

import { DashboardSkeleton } from "@/components/skeletons/dashboard-skeleton.tsx"
import { useStorageObjectUrl } from "@/hooks/use-storage-object-url.ts"
import { uploadExportLogoFile } from "@/lib/settings/upload-export-logo.ts"
import {
  useInspectionEvidenceSettingsQuery,
  useSystemSettingsQuery,
  useUpdateSystemSettingsMutation,
} from "@repo/domain-users/api"
import { EXPORT_LOGO_CONTENT_TYPES } from "@repo/domain-users/schemas"
import type { SystemSettingsDto } from "@repo/domain-users/schemas"
import { SUPPORTED_ORGANIZATION_TIMEZONES } from "@repo/domain-users/services"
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

function formatDateTime(value: string): string {
  return new Date(value).toLocaleString()
}

function SettingsPageHeader() {
  return (
    <header className="flex flex-col gap-1">
      <p className="text-xs font-medium tracking-widest text-muted-foreground uppercase">
        Administration
      </p>

      <h1 className="text-2xl font-medium tracking-tight">System Settings</h1>

      <p className="max-w-2xl text-sm text-muted-foreground">
        Organization profile, platform configuration, and links to specialized
        admin settings.
      </p>
    </header>
  )
}

function AdminUtilityCard({
  features,
}: {
  features: SystemSettingsDto["features"]
}) {
  return (
    <Card className="flex h-full flex-col border-border/80">
      <section aria-labelledby="related-admin-pages-heading">
        <CardHeader className="pb-3">
          <CardTitle className="text-base" id="related-admin-pages-heading">
            Related admin pages
          </CardTitle>

          <CardDescription>Jump to other admin areas.</CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-2">
          <LinkButton
            className="justify-start"
            to="/admin/overview"
            variant="outline"
          >
            Platform overview
          </LinkButton>

          <LinkButton
            className="justify-start"
            to="/admin/users"
            variant="outline"
          >
            Users &amp; access
          </LinkButton>

          <LinkButton
            className="justify-start"
            to="/admin/audit"
            variant="outline"
          >
            Audit logs
          </LinkButton>
        </CardContent>
      </section>

      <div aria-hidden className="mx-6 border-t border-border/60" />

      <section aria-labelledby="feature-flags-heading">
        <CardHeader className="pt-6 pb-3">
          <CardTitle className="text-base" id="feature-flags-heading">
            Feature flags
          </CardTitle>

          <CardDescription>
            Specialized settings live on dedicated pages.
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3 rounded-md border border-border/80 bg-muted/30 p-3">
            <div className="min-w-0">
              <p className="font-medium">AI analysis</p>

              <p className="truncate text-sm text-muted-foreground">
                {features.aiEnabled ? "Enabled" : "Disabled"} ·{" "}
                {features.vectorizationStatus}
              </p>
            </div>

            <LinkButton
              className="shrink-0"
              size="sm"
              to="/admin/ai"
              variant="outline"
            >
              AI settings
            </LinkButton>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-md border border-border/80 bg-muted/30 p-3">
            <div className="min-w-0">
              <p className="font-medium">Email notifications</p>

              <p className="text-sm text-muted-foreground">
                Per-site alert rules for inspections.
              </p>
            </div>

            <LinkButton
              className="shrink-0"
              size="sm"
              to="/admin/notifications"
              variant="outline"
            >
              Notifications
            </LinkButton>
          </div>
        </CardContent>
      </section>
    </Card>
  )
}

function OrganizationSummaryCard({
  counts,
}: {
  counts: SystemSettingsDto["counts"]
}) {
  const archivedSiteCount = counts.sites - counts.activeSites

  const summaryRows = [
    { label: "Members", value: counts.members },

    {
      label: "Mining sites",

      value: counts.activeSites,

      hint: archivedSiteCount > 0 ? `${archivedSiteCount} archived` : undefined,
    },

    { label: "Pending invitations", value: counts.pendingInvitations },
  ]

  return (
    <Card className="flex h-full flex-col border-border/80 bg-card shadow-sm">
      <CardHeader className="pb-4">
        <CardTitle className="text-base font-semibold tracking-tight">
          Organization summary
        </CardTitle>

        <CardDescription>Current footprint in ConMon.</CardDescription>
      </CardHeader>

      <CardContent className="grid flex-1 gap-4">
        {summaryRows.map((row) => (
          <div
            className="flex items-baseline justify-between gap-4 border-b border-border/60 pb-4 last:border-0 last:pb-0"

            key={row.label}
          >
            <span className="text-sm font-medium text-muted-foreground">
              {row.label}
            </span>

            <div className="text-right">
              <span className="text-2xl font-semibold tracking-tight tabular-nums md:text-3xl">
                {row.value}
              </span>

              {row.hint ? (
                <p className="text-xs text-muted-foreground">{row.hint}</p>
              ) : null}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

function OrganizationSettingsForm({
  organization,
}: {
  organization: SystemSettingsDto["organization"]
}) {
  const updateMutation = useUpdateSystemSettingsMutation()

  const [name, setName] = useState(organization.name)

  const [timezone, setTimezone] = useState(organization.timezone)

  const hasChanges =
    name !== organization.name || timezone !== organization.timezone

  async function handleSave() {
    try {
      await updateMutation.mutateAsync({
        ...(name !== organization.name ? { name } : {}),

        ...(timezone !== organization.timezone ? { timezone } : {}),
      })

      toast.success("Organization settings saved.")
    } catch (error) {
      const message =
        error instanceof HeadlessApiError
          ? error.message
          : "Could not save organization settings"

      toast.error(message)
    }
  }

  return (
    <div className="flex max-w-xl flex-col gap-4">
      <Field>
        <FieldLabel htmlFor="org-name">Organization name</FieldLabel>

        <Input
          disabled={updateMutation.isPending}

          id="org-name"

          onChange={(event) => setName(event.target.value)}

          value={name}
        />
      </Field>

      <Field>
        <FieldLabel htmlFor="org-slug">Slug</FieldLabel>

        <Input disabled id="org-slug" readOnly value={organization.slug} />

        <p className="text-sm text-muted-foreground">
          Used in URLs and sync scoping. Read-only.
        </p>
      </Field>

      <Field>
        <FieldLabel htmlFor="org-timezone">Timezone</FieldLabel>

        <Select
          disabled={updateMutation.isPending}

          onValueChange={setTimezone}

          value={timezone}
        >
          <SelectTrigger id="org-timezone">
            <SelectValue placeholder="Select timezone" />
          </SelectTrigger>

          <SelectContent>
            {SUPPORTED_ORGANIZATION_TIMEZONES.map((timezoneOption) => (
              <SelectItem
                key={timezoneOption.value}
                value={timezoneOption.value}
              >
                {timezoneOption.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <p className="text-sm text-muted-foreground">
          Used for scheduled jobs and report timestamps across sites.
        </p>
      </Field>

      <div className="flex flex-wrap gap-2">
        <Button
          disabled={!hasChanges || updateMutation.isPending}

          onClick={() => void handleSave()}

          type="button"
        >
          Save changes
        </Button>

        <p className="self-center text-sm text-muted-foreground">
          Organization ID: {organization.id}
        </p>
      </div>
    </div>
  )
}

function InspectionEvidenceSettingsCard() {
  const { data: evidenceSettings, isPending } =
    useInspectionEvidenceSettingsQuery()

  const updateMutation = useUpdateSystemSettingsMutation()

  async function toggleRequirement(
    field: "requireBeforePhoto" | "requireAfterPhoto",

    value: boolean
  ) {
    try {
      await updateMutation.mutateAsync({ [field]: value })

      toast.success("Inspection evidence settings saved.")
    } catch (error) {
      const message =
        error instanceof HeadlessApiError
          ? error.message
          : "Could not save inspection evidence settings"

      toast.error(message)
    }
  }

  if (isPending || !evidenceSettings) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Inspection evidence</CardTitle>

          <CardDescription>Loading evidence requirements…</CardDescription>
        </CardHeader>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Inspection evidence</CardTitle>

        <CardDescription>
          Control which photos artisans must capture for scores 1–2 before
          submit.
        </CardDescription>
      </CardHeader>

      <CardContent className="flex max-w-lg flex-col gap-4">
        <Field orientation="horizontal">
          <FieldLabel htmlFor="require-before-photo">
            Require before photo (scores 1–2)
          </FieldLabel>

          <Switch
            checked={evidenceSettings.requireBeforePhoto}

            disabled={updateMutation.isPending}

            id="require-before-photo"

            onCheckedChange={(checked) => {
              void toggleRequirement("requireBeforePhoto", checked)
            }}
          />
        </Field>

        <Field orientation="horizontal">
          <FieldLabel htmlFor="require-after-photo">
            Require after photo (scores 1–2)
          </FieldLabel>

          <Switch
            checked={evidenceSettings.requireAfterPhoto}

            disabled={updateMutation.isPending}

            id="require-after-photo"

            onCheckedChange={(checked) => {
              void toggleRequirement("requireAfterPhoto", checked)
            }}
          />
        </Field>
      </CardContent>
    </Card>
  )
}

function PlatformConfigurationCard({
  platform,
}: {
  platform: SystemSettingsDto["platform"]
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Platform configuration</CardTitle>

        <CardDescription>
          Read-only deployment details for this environment.
        </CardDescription>
      </CardHeader>

      <CardContent className="grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-sm text-muted-foreground">Database</p>

          <p className="font-medium capitalize">{platform.databaseProvider}</p>
        </div>

        <div>
          <p className="text-sm text-muted-foreground">Client origin</p>

          <p className="font-medium break-all">{platform.clientOrigin}</p>
        </div>

        <div>
          <p className="text-sm text-muted-foreground">PowerSync endpoint</p>

          <p className="font-medium break-all">{platform.powersyncUrl}</p>
        </div>

        <div>
          <p className="text-sm text-muted-foreground">PowerSync JWT</p>

          <Badge
            variant={platform.powersyncJwtConfigured ? "outline" : "secondary"}
          >
            {platform.powersyncJwtConfigured ? "Configured" : "Dev key pair"}
          </Badge>
        </div>
      </CardContent>
    </Card>
  )
}

function ExportLogoSettingsCard({
  exportLogoStorageKey,
}: {
  exportLogoStorageKey: string | null
}) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const updateMutation = useUpdateSystemSettingsMutation()

  const [isUploading, setIsUploading] = useState(false)

  const logoPreviewUrl = useStorageObjectUrl(exportLogoStorageKey)

  const acceptedTypes = EXPORT_LOGO_CONTENT_TYPES.join(",")

  async function handleFileSelected(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0]

    event.target.value = ""

    if (!file) {
      return
    }

    setIsUploading(true)

    try {
      const storageKey = await uploadExportLogoFile(file)

      await updateMutation.mutateAsync({ exportLogoStorageKey: storageKey })

      toast.success("Export logo saved.")
    } catch (error) {
      const message =
        error instanceof HeadlessApiError
          ? error.message
          : error instanceof Error
            ? error.message
            : "Could not upload export logo"

      toast.error(message)
    } finally {
      setIsUploading(false)
    }
  }

  async function handleRemoveLogo() {
    try {
      await updateMutation.mutateAsync({ exportLogoStorageKey: null })

      toast.success("Export logo removed.")
    } catch (error) {
      const message =
        error instanceof HeadlessApiError
          ? error.message
          : "Could not remove export logo"

      toast.error(message)
    }
  }

  const isBusy = isUploading || updateMutation.isPending

  return (
    <Card>
      <CardHeader>
        <CardTitle>Export logo</CardTitle>

        <CardDescription>
          Shown at the top-left of exported inspection PDFs and manager report
          exports for your organization.
        </CardDescription>
      </CardHeader>

      <CardContent className="flex max-w-2xl flex-col gap-4">
        <p className="text-sm text-muted-foreground">
          Use PNG or SVG with a transparent background. Recommended size:
          400×120 px (landscape header). Maximum file size: 2 MB. The logo is
          scaled to 120 pt wide in PDFs while preserving aspect ratio. Also
          appears on Reports PDF and Excel exports.
        </p>

        {logoPreviewUrl ? (
          <div className="rounded-md border border-border/80 bg-muted/20 p-4">
            <p className="mb-3 text-sm text-muted-foreground">Current logo</p>

            <img
              alt="Organization export logo preview"

              className="max-h-24 max-w-md object-contain"

              src={logoPreviewUrl}
            />
          </div>
        ) : (
          <div className="rounded-md border border-dashed border-border/80 bg-muted/10 p-6 text-center">
            <p className="text-sm text-muted-foreground">
              No export logo configured yet.
            </p>
          </div>
        )}

        <input
          accept={acceptedTypes}

          className="hidden"

          onChange={(event) => {
            void handleFileSelected(event)
          }}

          ref={fileInputRef}

          type="file"
        />

        <div className="flex flex-wrap gap-2">
          <Button
            disabled={isBusy}

            onClick={() => fileInputRef.current?.click()}

            type="button"

            variant={exportLogoStorageKey ? "outline" : "default"}
          >
            {exportLogoStorageKey ? "Replace logo" : "Upload logo"}
          </Button>

          {exportLogoStorageKey ? (
            <Button
              disabled={isBusy}

              onClick={() => void handleRemoveLogo()}

              type="button"

              variant="outline"
            >
              Remove logo
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}

export function AdminSettingsPage() {
  const {
    data: settings,
    isPending,
    isError,
    error,
    refetch,
  } = useSystemSettingsQuery()

  if (isPending) {
    return <DashboardSkeleton />
  }

  if (isError) {
    return (
      <div className="flex max-w-2xl flex-col gap-4">
        <SettingsPageHeader />

        <Alert variant="destructive">
          <AlertTitle>Could not load system settings</AlertTitle>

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
    return (
      <p className="text-muted-foreground">System settings are unavailable.</p>
    )
  }

  return (
    <div className="flex flex-col gap-8">
      <SettingsPageHeader />

      <Tabs className="gap-6" defaultValue="organization">
        <TabsList className="h-auto max-w-full flex-wrap justify-start">
          <TabsTrigger value="organization">Organization</TabsTrigger>

          <TabsTrigger value="inspections">Inspections</TabsTrigger>

          <TabsTrigger value="exports">Exports</TabsTrigger>

          <TabsTrigger value="platform">Platform</TabsTrigger>
        </TabsList>

        <TabsContent className="mt-0 flex flex-col gap-4" value="organization">
          <Card>
            <CardHeader>
              <CardTitle>Organization</CardTitle>

              <CardDescription>
                Created {formatDateTime(settings.organization.createdAt)} ·
                Updated {formatDateTime(settings.organization.updatedAt)}
              </CardDescription>
            </CardHeader>

            <CardContent>
              <OrganizationSettingsForm
                key={settings.organization.updatedAt}

                organization={settings.organization}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent className="mt-0 flex flex-col gap-4" value="inspections">
          <InspectionEvidenceSettingsCard />
        </TabsContent>

        <TabsContent className="mt-0 flex flex-col gap-4" value="exports">
          <ExportLogoSettingsCard
            exportLogoStorageKey={settings.exports.exportLogoStorageKey}

            key={settings.exports.exportLogoStorageKey ?? "no-logo"}
          />
        </TabsContent>

        <TabsContent className="mt-0 flex flex-col gap-4" value="platform">
          <PlatformConfigurationCard platform={settings.platform} />
        </TabsContent>
      </Tabs>

      <Separator className="bg-border/60" />

      <section
        aria-label="Settings overview"

        className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
      >
        <OrganizationSummaryCard counts={settings.counts} />

        <AdminUtilityCard features={settings.features} />
      </section>
    </div>
  )
}
