import type { OrgUserDto } from "@repo/domain-users/schemas"

/** Closed combobox trigger — same label as list items; truncate in the UI. */
export function formatArtisanTriggerLabel(artisan: OrgUserDto): string {
  return formatArtisanLabel(artisan)
}

/** Open list items — name + email for disambiguation. */
export function formatArtisanLabel(artisan: OrgUserDto): string {
  return `${artisan.name} (${artisan.email})`
}
