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

import { formatArtisanLabel } from "@/components/assignments/artisan-combobox-utils.ts"
import type { OrgUserDto } from "@repo/domain-users/schemas"

type ArtisanComboboxProps = {
  artisans: OrgUserDto[]
  value: string
  onValueChange: (artisanId: string) => void
  disabled?: boolean
  placeholder?: string
  className?: string
  /** When true, list includes an option to clear the selection (value ""). */
  allowEmpty?: boolean
  emptyLabel?: string
}

export function ArtisanCombobox({
  artisans,
  value,
  onValueChange,
  disabled = false,
  placeholder = "Select artisan",
  className,
  allowEmpty = false,
  emptyLabel = "Unassigned",
}: ArtisanComboboxProps) {
  const [open, setOpen] = useState(false)
  const selectedArtisan = artisans.find((artisan) => artisan.id === value)

  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger asChild>
        <Button
          aria-expanded={open}
          className={cn(
            "h-9 min-h-0 w-full justify-between gap-1.5 px-2.5 font-normal shadow-xs",
            !selectedArtisan && "text-muted-foreground",
            className
          )}
          disabled={disabled}
          role="combobox"
          type="button"
          variant="outline"
        >
          <span className="min-w-0 flex-1 overflow-hidden text-left">
            {selectedArtisan ? (
              <span className="block truncate">
                {selectedArtisan.name}
                <span className="text-muted-foreground">
                  {" "}
                  ({selectedArtisan.email})
                </span>
              </span>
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
          <CommandInput placeholder="Search artisans..." />
          <CommandList className="pt-1">
            <CommandEmpty>No artisans found.</CommandEmpty>
            {allowEmpty ? (
              <CommandItem
                data-checked={value === "" ? true : undefined}
                onSelect={() => {
                  onValueChange("")
                  setOpen(false)
                }}
                value="__unassigned__"
              >
                {emptyLabel}
              </CommandItem>
            ) : null}
            {artisans.map((artisan) => (
              <CommandItem
                key={artisan.id}
                data-checked={value === artisan.id ? true : undefined}
                onSelect={() => {
                  onValueChange(artisan.id)
                  setOpen(false)
                }}
                value={`${artisan.name} ${artisan.email}`}
              >
                {formatArtisanLabel(artisan)}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
