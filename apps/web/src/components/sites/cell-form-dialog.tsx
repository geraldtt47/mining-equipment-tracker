import { useState } from "react"

import { Button } from "@repo/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@repo/ui/components/dialog"
import { Field, FieldGroup, FieldLabel } from "@repo/ui/components/field"
import { Input } from "@repo/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select"
import { Textarea } from "@repo/ui/components/textarea"

import { ArtisanCombobox } from "@/components/assignments/artisan-combobox.tsx"
import { cellTypeLabels, type CellType } from "@repo/domain-hierarchy/schemas"
import type { OrgUserDto } from "@repo/domain-users/schemas"

export type CellFormValues = {
  cellNumber: string
  cellType: CellType
  description: string
  imageUrl: string
  artisanIds: string[]
}

type CellFormDialogProps = {
  open: boolean
  title: string
  artisans: OrgUserDto[]
  defaultValues: CellFormValues
  isSubmitting?: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (values: CellFormValues) => Promise<void>
}

const cellTypes = Object.keys(cellTypeLabels) as CellType[]

export function CellFormDialog({
  open,
  title,
  artisans,
  defaultValues,
  isSubmitting = false,
  onOpenChange,
  onSubmit,
}: CellFormDialogProps) {
  const [cellNumber, setCellNumber] = useState(defaultValues.cellNumber)
  const [cellType, setCellType] = useState<CellType>(defaultValues.cellType)
  const [description, setDescription] = useState(defaultValues.description)
  const [imageUrl, setImageUrl] = useState(defaultValues.imageUrl)
  const [artisanIds, setArtisanIds] = useState<string[]>(
    defaultValues.artisanIds
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="cell-number">Cell Name</FieldLabel>
            <Input
              id="cell-number"
              value={cellNumber}
              onChange={(event) => {
                setCellNumber(event.target.value)
              }}
            />
          </Field>
          <Field>
            <FieldLabel>Cell Type</FieldLabel>
            <Select
              value={cellType}
              onValueChange={(value) => {
                setCellType(value as CellType)
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {cellTypes.map((type) => (
                  <SelectItem key={type} value={type}>
                    {cellTypeLabels[type]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field>
            <FieldLabel>Assigned To</FieldLabel>
            {artisans.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No artisans in this organization.
              </p>
            ) : (
              <ArtisanCombobox
                allowEmpty
                artisans={artisans}
                disabled={isSubmitting}
                onValueChange={(artisanId) => {
                  setArtisanIds(artisanId ? [artisanId] : [])
                }}
                value={artisanIds[0] ?? ""}
              />
            )}
          </Field>
          <Field>
            <FieldLabel htmlFor="cell-description">Description</FieldLabel>
            <Textarea
              id="cell-description"
              value={description}
              onChange={(event) => {
                setDescription(event.target.value)
              }}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="cell-image">Image URL (Optional)</FieldLabel>
            <Input
              id="cell-image"
              value={imageUrl}
              onChange={(event) => {
                setImageUrl(event.target.value)
              }}
            />
          </Field>
        </FieldGroup>
        <DialogFooter>
          <Button
            disabled={isSubmitting || cellNumber.trim().length === 0}
            onClick={() => {
              void onSubmit({
                cellNumber: cellNumber.trim(),
                cellType,
                description,
                imageUrl,
                artisanIds,
              })
            }}
          >
            Save Cell
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
