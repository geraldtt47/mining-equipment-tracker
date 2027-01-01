import {
  DEFAULT_INSPECTION_EVIDENCE_REQUIREMENTS,
  DEFAULT_ORGANIZATION_TIMEZONE,
  organizationMetadataSchema,
  type OrganizationMetadata,
} from "../schemas/system-settings"

export function parseOrganizationMetadata(
  metadata: string | null | undefined
): OrganizationMetadata {
  if (!metadata || metadata.trim() === "") {
    return {
      timezone: DEFAULT_ORGANIZATION_TIMEZONE,
      inspectionEvidence: { ...DEFAULT_INSPECTION_EVIDENCE_REQUIREMENTS },
      exportLogoStorageKey: null,
    }
  }

  try {
    const parsed = JSON.parse(metadata) as unknown
    return organizationMetadataSchema.parse(parsed)
  } catch {
    return {
      timezone: DEFAULT_ORGANIZATION_TIMEZONE,
      inspectionEvidence: { ...DEFAULT_INSPECTION_EVIDENCE_REQUIREMENTS },
      exportLogoStorageKey: null,
    }
  }
}

export function serializeOrganizationMetadata(
  metadata: OrganizationMetadata
): string {
  return JSON.stringify(organizationMetadataSchema.parse(metadata))
}

export const SUPPORTED_ORGANIZATION_TIMEZONES = [
  { value: "Africa/Johannesburg", label: "South Africa (SAST)" },
  { value: "Africa/Windhoek", label: "Namibia" },
  { value: "Africa/Maputo", label: "Mozambique" },
  { value: "Africa/Lusaka", label: "Zambia" },
  { value: "Africa/Harare", label: "Zimbabwe" },
  { value: "UTC", label: "UTC" },
] as const
