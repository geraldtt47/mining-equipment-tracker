import { z } from "zod"

const appRoleSchema = z.enum(["ADMIN", "MANAGER", "ARTISAN"])
const cellTypeSchema = z.enum(["STANDARD", "MECHANICAL", "PNEUMATIC"])

export const miningDemoPersonnelSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(1),
  appRole: appRoleSchema,
  orgRole: z.string().min(1),
  authRole: z.string().min(1),
  avatarFile: z.string().optional(),
})

export const miningDemoCellSchema = z.object({
  cellNumber: z.string().min(1),
  cellType: cellTypeSchema,
  heroImageFile: z.string().optional(),
})

export const miningDemoSectionSchema = z.object({
  name: z.string().min(1),
  artisanEmails: z.array(z.string().email()).min(1),
  cells: z.array(miningDemoCellSchema).min(1),
})

export const miningDemoSiteSchema = z.object({
  name: z.string().min(1),
  slug: z.string().min(1),
  managerEmail: z.string().email(),
  inspectionsPerCell: z.number().int().min(1).max(24),
  sections: z.array(miningDemoSectionSchema).min(1),
})

export const miningDemoPersonnelFileSchema = z.object({
  admin: miningDemoPersonnelSchema,
  managers: z.array(miningDemoPersonnelSchema),
  artisans: z.array(miningDemoPersonnelSchema),
})

export const miningDemoSitesFileSchema = z.object({
  siteSlugs: z.array(z.string().min(1)),
  sites: z.array(miningDemoSiteSchema).min(1),
})

export const miningDemoImageManifestSchema = z.record(
  z.string(),
  z.object({
    slug: z.string().min(1),
    before: z.string().min(1),
    after: z.string().min(1),
  })
)

const miningDemoComponentScoresSchema = z.record(
  z.string(),
  z.number().int().min(1).max(6)
)

export const miningDemoInspectionScoresSchema = z.record(
  z.string(),
  z.record(z.string(), miningDemoComponentScoresSchema)
)

export const miningDemoAuditLogSchema = z.object({
  actorEmail: z.string().email(),
  action: z.string().min(1),
  resourceType: z.string().min(1),
  resourceLabel: z.string().optional(),
  details: z.string().optional(),
  ipAddress: z.string().optional(),
  daysAgo: z.number().int().min(0),
  hoursAgo: z.number().int().min(0).optional(),
  siteSlug: z.string().optional(),
  sectionIndex: z.number().int().min(0).optional(),
  cellIndex: z.number().int().min(0).optional(),
})

export const miningDemoAuditLogFileSchema = z.object({
  entries: z.array(miningDemoAuditLogSchema),
})

export type MiningDemoPersonnelFixture = z.infer<typeof miningDemoPersonnelSchema>
export type MiningDemoCellFixture = z.infer<typeof miningDemoCellSchema>
export type MiningDemoSectionFixture = z.infer<typeof miningDemoSectionSchema>
export type MiningDemoSiteFixture = z.infer<typeof miningDemoSiteSchema>
export type MiningDemoAuditLogFixture = z.infer<typeof miningDemoAuditLogSchema>
