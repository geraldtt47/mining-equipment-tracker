import { useId, useMemo, useState } from "react"

import { Button } from "@repo/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@repo/ui/components/dialog"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@repo/ui/components/field"
import { Input } from "@repo/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select"
import { Textarea } from "@repo/ui/components/textarea"

import { compressImageToWebp } from "@/lib/powersync/compress-image"
import { ArtisanCombobox } from "@/components/assignments/artisan-combobox.tsx"
import { DateTimePicker } from "@/components/forms/datetime-picker.tsx"
import { ComponentCombobox } from "@/components/inspection/component-combobox.tsx"
import type { ComponentTemplateDto } from "@repo/domain-hierarchy/schemas"
import type { CreateBreakdownReportValues } from "@repo/domain-inspections/schemas"
import { useUsersQuery } from "@repo/domain-users/api"
import { apiRequest } from "@repo/shared/http"

type BreakdownDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  cellId: string
  components: ComponentTemplateDto[]
  isPending: boolean
  onSubmit: (values: CreateBreakdownReportValues) => Promise<void>
}

const spareAvailabilityOptions = [
  "On site",
  "Ordered",
  "Not available",
  "Vendor required",
] as const

export function BreakdownDialog({
  open,
  onOpenChange,
  cellId,
  components,
  isPending,
  onSubmit,
}: BreakdownDialogProps) {
  const photoInputId = useId()
  const componentComboboxId = useId()
  const { data: users = [] } = useUsersQuery({ enabled: open, status: "all" })
  const artisans = useMemo(
    () => users.filter((user) => user.appRole === "ARTISAN"),
    [users]
  )
  const [breakdownType, setBreakdownType] = useState("Mechanical")
  const [description, setDescription] = useState("")
  const [fitterArtisanId, setFitterArtisanId] = useState("")
  const [spareAvailability, setSpareAvailability] = useState("")
  const [startedAt, setStartedAt] = useState<Date | undefined>()
  const [endedAt, setEndedAt] = useState<Date | undefined>()
  const [componentId, setComponentId] = useState("")
  const [photoKeys, setPhotoKeys] = useState<string[]>([])

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Breakdown / Incident</DialogTitle>
        </DialogHeader>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="breakdown-type">Breakdown Type</FieldLabel>
            <Input
              id="breakdown-type"
              onChange={(event) => {
                setBreakdownType(event.target.value)
              }}
              placeholder="e.g. Mechanical"
              value={breakdownType}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor={componentComboboxId}>Component</FieldLabel>
            <ComponentCombobox
              allowEmpty
              components={components}
              disabled={isPending}
              emptyLabel="None"
              id={componentComboboxId}
              onValueChange={setComponentId}
              placeholder="Select component (optional)"
              value={componentId}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="breakdown-started-at">
              Incident Start
            </FieldLabel>
            <DateTimePicker
              disabled={isPending}
              id="breakdown-started-at"
              onChange={setStartedAt}
              placeholder="Select start date and time"
              value={startedAt}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="breakdown-ended-at">Incident End</FieldLabel>
            <DateTimePicker
              disabled={isPending}
              id="breakdown-ended-at"
              onChange={setEndedAt}
              placeholder="Select end date and time"
              value={endedAt}
            />
          </Field>
          <Field>
            <FieldLabel>Fitter Artisan</FieldLabel>
            {artisans.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No artisans in this organization.
              </p>
            ) : (
              <ArtisanCombobox
                artisans={artisans}
                disabled={isPending}
                onValueChange={setFitterArtisanId}
                placeholder="Select fitter artisan"
                value={fitterArtisanId}
              />
            )}
          </Field>
          <Field>
            <FieldLabel>Spare Availability</FieldLabel>
            <Select
              onValueChange={setSpareAvailability}
              value={spareAvailability || undefined}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select spare availability" />
              </SelectTrigger>
              <SelectContent>
                {spareAvailabilityOptions.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field>
            <FieldLabel htmlFor={photoInputId}>Incident Photo</FieldLabel>
            <Input
              accept="image/*"
              capture="environment"
              id={photoInputId}
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (!file) {
                  return
                }
                void (async () => {
                  const webp = await compressImageToWebp(file)
                  const presign = await apiRequest<{
                    uploadUrl: string
                    storageKey: string
                  }>("/api/media/presign", {
                    method: "POST",
                    body: {
                      filename: "breakdown.webp",
                      contentType: "image/webp",
                      purpose: "breakdown",
                    },
                  })
                  await fetch(presign.uploadUrl, {
                    method: "PUT",
                    headers: { "content-type": "image/webp" },
                    body: webp,
                  })
                  setPhotoKeys((current) => [...current, presign.storageKey])
                })()
              }}
              type="file"
            />
            {photoKeys.length > 0 ? (
              <FieldDescription>
                {photoKeys.length} photo{photoKeys.length === 1 ? "" : "s"}{" "}
                attached
              </FieldDescription>
            ) : null}
          </Field>
          <Field>
            <FieldLabel htmlFor="breakdown-description">Description</FieldLabel>
            <Textarea
              id="breakdown-description"
              onChange={(event) => {
                setDescription(event.target.value)
              }}
              value={description}
            />
          </Field>
        </FieldGroup>
        <DialogFooter>
          <Button
            disabled={isPending || fitterArtisanId.length === 0}
            onClick={() => {
              const fitterArtisan = artisans.find(
                (artisan) => artisan.id === fitterArtisanId
              )
              void onSubmit({
                cellId,
                componentId: componentId || undefined,
                breakdownType,
                description,
                startedAt: startedAt?.toISOString() ?? "",
                endedAt: endedAt?.toISOString() ?? "",
                fitterName: fitterArtisan?.name ?? "",
                spareAvailability,
                photoKeys,
              })
            }}
            type="button"
          >
            Submit Incident
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
