import { z } from "zod"

import {
  DEFAULT_INSPECTION_EVIDENCE_REQUIREMENTS,
  inspectionEvidenceRequirementsSchema,
  type InspectionEvidenceRequirements,
} from "@repo/shared/schemas/inspection-evidence"

export {
  DEFAULT_INSPECTION_EVIDENCE_REQUIREMENTS,
  type InspectionEvidenceRequirements,
}

export const DEFAULT_ORGANIZATION_TIMEZONE = "Africa/Johannesburg"

export const EXPORT_LOGO_MAX_BYTES = 2 * 1024 * 1024

export const EXPORT_LOGO_CONTENT_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
] as const

export const exportLogoContentTypeSchema = z.enum(EXPORT_LOGO_CONTENT_TYPES)

export const exportLogoPresignSchema = z.object({
  contentType: exportLogoContentTypeSchema,
})

export const exportSettingsSchema = z.object({
  exportLogoStorageKey: z.string().nullable(),
})

export const organizationMetadataSchema = z.object({
  timezone: z.string().min(1).default(DEFAULT_ORGANIZATION_TIMEZONE),
  inspectionEvidence: inspectionEvidenceRequirementsSchema.default(
    DEFAULT_INSPECTION_EVIDENCE_REQUIREMENTS
  ),
  exportLogoStorageKey: z.string().min(1).nullable().default(null),
})

export const organizationSettingsSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  timezone: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export const inspectionEvidenceSettingsSchema =
  inspectionEvidenceRequirementsSchema

export const systemPlatformConfigSchema = z.object({
  databaseProvider: z.literal("postgres"),
  powersyncUrl: z.string(),
  powersyncJwtConfigured: z.boolean(),
  clientOrigin: z.string(),
})

export const systemSettingsCountsSchema = z.object({
  members: z.number(),
  sites: z.number(),
  activeSites: z.number(),
  pendingInvitations: z.number(),
})

export const systemSettingsFeaturesSchema = z.object({
  aiEnabled: z.boolean(),
  vectorizationStatus: z.string(),
})

export const systemSettingsSchema = z.object({
  organization: organizationSettingsSchema,
  exports: exportSettingsSchema,
  platform: systemPlatformConfigSchema,
  counts: systemSettingsCountsSchema,
  features: systemSettingsFeaturesSchema,
})

export const updateOrganizationSettingsSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    timezone: z.string().trim().min(1).max(64).optional(),
    requireBeforePhoto: z.boolean().optional(),
    requireAfterPhoto: z.boolean().optional(),
    exportLogoStorageKey: z.string().trim().min(1).nullable().optional(),
  })
  .refine(
    (values) =>
      values.name !== undefined ||
      values.timezone !== undefined ||
      values.requireBeforePhoto !== undefined ||
      values.requireAfterPhoto !== undefined ||
      values.exportLogoStorageKey !== undefined,
    {
      message: "At least one field is required",
    }
  )

export type ExportLogoContentType = z.infer<typeof exportLogoContentTypeSchema>
export type ExportLogoPresignValues = z.infer<typeof exportLogoPresignSchema>
export type ExportSettingsDto = z.infer<typeof exportSettingsSchema>
export type InspectionEvidenceSettingsDto = z.infer<
  typeof inspectionEvidenceSettingsSchema
>
export type OrganizationMetadata = z.infer<typeof organizationMetadataSchema>
export type OrganizationSettingsDto = z.infer<typeof organizationSettingsSchema>
export type SystemPlatformConfigDto = z.infer<typeof systemPlatformConfigSchema>
export type SystemSettingsCountsDto = z.infer<typeof systemSettingsCountsSchema>
export type SystemSettingsFeaturesDto = z.infer<
  typeof systemSettingsFeaturesSchema
>
export type SystemSettingsDto = z.infer<typeof systemSettingsSchema>
export type UpdateOrganizationSettingsValues = z.infer<
  typeof updateOrganizationSettingsSchema
>
