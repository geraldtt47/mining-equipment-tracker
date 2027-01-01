import { useId, useState } from "react"
import { CalendarIcon, Clock } from "lucide-react"
import { Button } from "@repo/ui/components/button"
import { Calendar } from "@repo/ui/components/calendar"
import { Field, FieldLabel } from "@repo/ui/components/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@repo/ui/components/input-group"
import { Popover, PopoverContent, PopoverTrigger } from "@repo/ui/components/popover"
import { cn } from "@repo/ui/lib/utils"

type DateTimePickerProps = {
  id?: string
  value?: Date
  onChange: (value: Date | undefined) => void
  disabled?: boolean
  placeholder?: string
  className?: string
}

function formatDateTime(date: Date): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date)
}

function toTimeValue(date: Date): string {
  const hours = String(date.getHours()).padStart(2, "0")
  const minutes = String(date.getMinutes()).padStart(2, "0")
  return `${hours}:${minutes}`
}

function applyTimeToDate(date: Date, timeValue: string): Date {
  const [hours, minutes] = timeValue.split(":").map(Number)
  const next = new Date(date)
  next.setHours(hours ?? 0, minutes ?? 0, 0, 0)
  return next
}

export function DateTimePicker({
  id,
  value,
  onChange,
  disabled = false,
  placeholder = "Pick date and time",
  className,
}: DateTimePickerProps) {
  const [open, setOpen] = useState(false)
  const timeInputId = useId()
  const timeValue = value ? toTimeValue(value) : ""

  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger asChild>
        <Button
          className={cn(
            "w-full justify-start text-left font-normal",
            !value && "text-muted-foreground",
            className
          )}
          disabled={disabled}
          id={id}
          type="button"
          variant="outline"
        >
          <CalendarIcon aria-hidden className="mr-2 size-4" />
          {value ? formatDateTime(value) : placeholder}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="single"
          onSelect={(date) => {
            if (!date) {
              onChange(undefined)
              return
            }

            if (value) {
              onChange(applyTimeToDate(date, toTimeValue(value)))
              return
            }

            onChange(applyTimeToDate(date, "00:00"))
          }}
          selected={value}
        />
        <div className="border-t p-3">
          <Field className="gap-2">
            <FieldLabel
              className="text-xs font-normal text-muted-foreground"
              htmlFor={timeInputId}
            >
              Time
            </FieldLabel>
            <InputGroup>
              <InputGroupInput
                className="appearance-none [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
                disabled={disabled}
                id={timeInputId}
                onChange={(event) => {
                  const time = event.target.value
                  if (!time) {
                    return
                  }

                  const baseDate = value ?? new Date()
                  onChange(applyTimeToDate(baseDate, time))
                }}
                type="time"
                value={timeValue}
              />
              <InputGroupAddon align="inline-end">
                <Clock aria-hidden className="text-muted-foreground" />
              </InputGroupAddon>
            </InputGroup>
          </Field>
        </div>
      </PopoverContent>
    </Popover>
  )
}
