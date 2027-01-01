import { z } from "zod"

export const DEFAULT_NOTIFICATION_SETTINGS = {
  criticalInspection: true,
  breakdownSubmitted: true,
  everyInspection: false,
} as const

export const siteNotificationSettingSchema = z.object({
  id: z.string(),
  siteId: z.string(),
  criticalInspection: z.boolean(),
  breakdownSubmitted: z.boolean(),
  everyInspection: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export const updateNotificationSettingsSchema = z.object({
  criticalInspection: z.boolean().optional(),
  breakdownSubmitted: z.boolean().optional(),
  everyInspection: z.boolean().optional(),
})

export type SiteNotificationSettingDto = z.infer<
  typeof siteNotificationSettingSchema
>
export type UpdateNotificationSettingsValues = z.infer<
  typeof updateNotificationSettingsSchema
>
