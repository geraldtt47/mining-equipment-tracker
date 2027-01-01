import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"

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
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@repo/ui/components/field"
import { Input } from "@repo/ui/components/input"
import { Textarea } from "@repo/ui/components/textarea"
import { createSectionSchema } from "@repo/domain-hierarchy/schemas"
import type { CreateSectionValues } from "@repo/domain-hierarchy/schemas"
type AddSectionDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (values: CreateSectionValues) => Promise<void>
  isSubmitting?: boolean
}

export function AddSectionDialog({
  open,
  onOpenChange,
  onSubmit,
  isSubmitting = false,
}: AddSectionDialogProps) {
  const form = useForm<CreateSectionValues>({
    resolver: zodResolver(createSectionSchema),
    defaultValues: {
      name: "",
      description: "",
    },
  })

  async function handleSubmit(values: CreateSectionValues) {
    await onSubmit(values)
    form.reset()
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Section</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            void form.handleSubmit(handleSubmit)(event)
          }}
        >
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="section-name">Section Name</FieldLabel>
              <Input id="section-name" {...form.register("name")} />
              {form.formState.errors.name ? (
                <FieldError>{form.formState.errors.name.message}</FieldError>
              ) : null}
            </Field>
            <Field>
              <FieldLabel htmlFor="section-description">
                Section Description
              </FieldLabel>
              <Textarea
                id="section-description"
                {...form.register("description")}
              />
            </Field>
          </FieldGroup>
          <DialogFooter className="mt-4">
            <Button disabled={isSubmitting} type="submit">
              Add Section
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
