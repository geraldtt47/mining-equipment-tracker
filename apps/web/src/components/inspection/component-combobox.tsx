import { useState } from "react"

import { Button } from "@repo/ui/components/button"
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@repo/ui/components/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@repo/ui/components/popover"
import { cn } from "@repo/ui/lib/utils"
import { ChevronDownIcon } from "lucide-react"
import type { ComponentTemplateDto } from "@repo/domain-hierarchy/schemas"

type ComponentComboboxProps = {
  components: ComponentTemplateDto[]
  value: string
  onValueChange: (componentId: string) => void
  disabled?: boolean
  id?: string
  placeholder?: string
  className?: string
  /** When true, list includes an option to clear the selection (value ""). */
  allowEmpty?: boolean
  emptyLabel?: string
}

export function ComponentCombobox({
  components,
  value,
  onValueChange,
  disabled = false,
  id,
  placeholder = "Select component",
  className,
  allowEmpty = false,
  emptyLabel = "None",
}: ComponentComboboxProps) {
  const [open, setOpen] = useState(false)
  const selectedComponent = components.find(
    (component) => component.id === value
  )

  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger asChild>
        <Button
          aria-expanded={open}
          className={cn(
            "h-9 min-h-0 w-full justify-between gap-1.5 px-2.5 font-normal shadow-xs",
            !selectedComponent && "text-muted-foreground",
            className
          )}
          disabled={disabled}
          id={id}
          role="combobox"
          type="button"
          variant="outline"
        >
          <span className="min-w-0 flex-1 overflow-hidden text-left">
            {selectedComponent ? (
              <span className="block truncate">{selectedComponent.name}</span>
            ) : (
              <span className="block truncate">{placeholder}</span>
            )}
          </span>
          <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[var(--radix-popover-trigger-width)] p-0"
      >
        <Command className="gap-1">
          <CommandInput placeholder="Search components..." />
          <CommandList className="pt-1">
            <CommandEmpty>No components found.</CommandEmpty>
            {allowEmpty ? (
              <CommandItem
                data-checked={value === "" ? true : undefined}
                onSelect={() => {
                  onValueChange("")
                  setOpen(false)
                }}
                value="__none__"
              >
                {emptyLabel}
              </CommandItem>
            ) : null}
            {components.map((component) => (
              <CommandItem
                key={component.id}
                data-checked={value === component.id ? true : undefined}
                onSelect={() => {
                  onValueChange(component.id)
                  setOpen(false)
                }}
                value={component.name}
              >
                {component.name}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
