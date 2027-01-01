import { Field, FieldLabel } from "@repo/ui/components/field"
import { Input } from "@repo/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select"
import type { SectionDto } from "@repo/domain-hierarchy/schemas"

export type AiScopeFilterValues = {
  dateFrom: string
  dateTo: string
  sectionId: string
}

type AiScopeFiltersProps = {
  sections: SectionDto[]
  values: AiScopeFilterValues
  onChange: (values: AiScopeFilterValues) => void
  layout?: "stack" | "sidebar"
}

export function AiScopeFilters({
  sections,
  values,
  onChange,
  layout = "stack",
}: AiScopeFiltersProps) {
  const dateFields = (
    <>
      <Field>
        <FieldLabel htmlFor="ai-date-from">Date from</FieldLabel>
        <Input
          id="ai-date-from"
          onChange={(event) => {
            onChange({ ...values, dateFrom: event.target.value })
          }}
          type="date"
          value={values.dateFrom}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="ai-date-to">Date to</FieldLabel>
        <Input
          id="ai-date-to"
          onChange={(event) => {
            onChange({ ...values, dateTo: event.target.value })
          }}
          type="date"
          value={values.dateTo}
        />
      </Field>
    </>
  )

  const sectionField = (
    <Field>
      <FieldLabel>Section</FieldLabel>
      <Select
        onValueChange={(sectionId) => {
          onChange({ ...values, sectionId })
        }}
        value={values.sectionId}
      >
        <SelectTrigger>
          <SelectValue placeholder="All Sections" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Sections</SelectItem>
          {sections.map((section) => (
            <SelectItem key={section.id} value={section.id}>
              {section.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )

  if (layout === "sidebar") {
    return (
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {dateFields}
        </div>
        {sectionField}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {dateFields}
      {sectionField}
    </div>
  )
}
