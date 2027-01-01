import { z } from "zod"

import { appRoleSchema } from "@repo/shared/schemas/roles"

/** Mirrors `@repo/domain-assignments` assignment DTO — kept local to avoid users → assignments package cycle. */
const userProfileAssignmentSchema = z.object({
  id: z.string(),
  scopeKey: z.string(),
  userId: z.string(),
  siteId: z.string(),
  sectionId: z.string().nullable(),
  cellId: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export const usersListStatusSchema = z.enum(["all", "active", "archived"])

export const usersListQuerySchema = z.object({
  status: usersListStatusSchema.optional().default("active"),
})

export const patchUserSchema = z
  .object({
    appRole: appRoleSchema.optional(),
    canCreateSites: z.boolean().optional(),
  })
  .refine(
    (values) =>
      values.appRole !== undefined || values.canCreateSites !== undefined,
    { message: "At least one field is required" }
  )

export const orgUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  appRole: appRoleSchema,
  canCreateSites: z.boolean(),
  image: z.string().nullable().optional(),
  archivedAt: z.string().nullable(),
  accessRevoked: z.boolean(),
})

export const userSiteManagerSchema = z.object({
  siteId: z.string(),
  siteName: z.string(),
  managers: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      email: z.string(),
      image: z.string().nullable().optional(),
    })
  ),
})

export const userProfileSchema = orgUserSchema.extend({
  memberSince: z.string(),
  assignments: z.array(userProfileAssignmentSchema),
  siteManagers: z.array(userSiteManagerSchema),
  workSummary: z.object({
    inspectionsSubmitted: z.number().int().nonnegative(),
    breakdownReportsFiled: z.number().int().nonnegative(),
    sitesInspected: z.number().int().nonnegative(),
    cellsInspected: z.number().int().nonnegative(),
  }),
})

export const userWorkTypeSchema = z.enum(["all", "inspection", "breakdown"])

export const userWorkStatusSchema = z.enum([
  "all",
  "DRAFT",
  "SUBMITTED",
  "FILED",
])

export const userWorkQuerySchema = z.object({
  search: z.string().trim().optional(),
  type: userWorkTypeSchema.optional().default("all"),
  status: userWorkStatusSchema.optional().default("all"),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).optional().default(20),
})

export const userWorkItemSchema = z.object({
  id: z.string(),
  type: z.enum(["inspection", "breakdown"]),
  date: z.string(),
  siteId: z.string(),
  siteName: z.string(),
  cellId: z.string(),
  cellNumber: z.string(),
  status: z.string(),
})

export const userWorkResponseSchema = z.object({
  items: z.array(userWorkItemSchema),
  pagination: z.object({
    page: z.number().int().positive(),
    pageSize: z.number().int().positive(),
    total: z.number().int().nonnegative(),
    totalPages: z.number().int().nonnegative(),
  }),
})

export type UsersListStatus = z.infer<typeof usersListStatusSchema>
export type UsersListQueryValues = z.infer<typeof usersListQuerySchema>
export type PatchUserValues = z.infer<typeof patchUserSchema>
export type OrgUserDto = z.infer<typeof orgUserSchema>
export type UserSiteManagerDto = z.infer<typeof userSiteManagerSchema>
export type UserProfileDto = z.infer<typeof userProfileSchema>
export type UserWorkType = z.infer<typeof userWorkTypeSchema>
export type UserWorkStatus = z.infer<typeof userWorkStatusSchema>
export type UserWorkQueryValues = z.infer<typeof userWorkQuerySchema>
export type UserWorkItemDto = z.infer<typeof userWorkItemSchema>
export type UserWorkResponseDto = z.infer<typeof userWorkResponseSchema>
