import { z } from "zod"

export const auditActionSchema = z.enum([
  "SITE_CREATED",
  "SITE_UPDATED",
  "SITE_ARCHIVED",
  "USER_INVITED",
  "USER_ROLE_CHANGED",
  "USER_ARCHIVED",
  "USER_RESTORED",
  "USER_ACCESS_REVOKED",
  "USER_ACCESS_RESTORED",
  "ASSIGNMENT_CREATED",
  "INSPECTION_SUBMITTED",
  "NOTIFICATION_SETTINGS_CHANGED",
  "AI_SETTINGS_CHANGED",
  "BREAKDOWN_REPORTED",
])

export const auditLogSchema = z.object({
  id: z.string(),
  actorId: z.string().nullable(),
  actorName: z.string(),
  action: auditActionSchema,
  resourceType: z.string(),
  resourceId: z.string().nullable(),
  resourceLabel: z.string().nullable(),
  details: z.string().nullable(),
  ipAddress: z.string().nullable(),
  createdAt: z.string(),
})

export const auditLogQuerySchema = z.object({
  action: auditActionSchema.optional(),
  search: z.string().trim().optional(),
  limit: z.coerce.number().int().min(1).max(500).optional(),
})

export type AuditAction = z.infer<typeof auditActionSchema>
export type AuditLogDto = z.infer<typeof auditLogSchema>
export type AuditLogQueryValues = z.infer<typeof auditLogQuerySchema>

export const AUDIT_ACTION_LABELS: Record<AuditAction, string> = {
  SITE_CREATED: "Site Created",
  SITE_UPDATED: "Site Updated",
  SITE_ARCHIVED: "Site Archived",
  USER_INVITED: "User Invited",
  USER_ROLE_CHANGED: "User Role Changed",
  USER_ARCHIVED: "User Archived",
  USER_RESTORED: "User Restored",
  USER_ACCESS_REVOKED: "User Access Revoked",
  USER_ACCESS_RESTORED: "User Access Restored",
  ASSIGNMENT_CREATED: "Assignment Created",
  INSPECTION_SUBMITTED: "Inspection Submitted",
  NOTIFICATION_SETTINGS_CHANGED: "Notification Settings Changed",
  AI_SETTINGS_CHANGED: "AI Settings Changed",
  BREAKDOWN_REPORTED: "Breakdown Reported",
}
