import { z } from "zod"

export const DEFAULT_COMPONENT_TEMPLATE_NAMES = [
  "Disperser",
  "Hood",
  "Rotor",
  "Draft tube",
  "False bottom",
  "Air pipe",
  "Bearing",
  "V-belts",
  "Motor Pulley",
  "Mechanism frame",
  "Stand pipe",
  "Stator",
] as const

export function slugifySiteName(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")

  return slug.length > 0 ? slug : "site"
}

export const siteSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  organizationId: z.string(),
  archivedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export const createSiteSchema = z.object({
  name: z.string().trim().min(1, "Site name is required").max(120),
  slug: z.string().trim().min(1).max(80).optional(),
})

export const updateSiteSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  slug: z.string().trim().min(1).max(80).optional(),
})

export const sitesRegistryStatusSchema = z.enum(["all", "active", "archived"])

export const sitesRegistryQuerySchema = z.object({
  search: z.string().trim().optional(),
  status: sitesRegistryStatusSchema.optional().default("active"),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).optional().default(20),
})

export const siteRegistryRowSchema = siteSchema.extend({
  sectionCount: z.number().int().nonnegative(),
  cellCount: z.number().int().nonnegative(),
})

export const sitesRegistryResponseSchema = z.object({
  sites: z.array(siteRegistryRowSchema),
  pagination: z.object({
    page: z.number().int().positive(),
    pageSize: z.number().int().positive(),
    total: z.number().int().nonnegative(),
    totalPages: z.number().int().nonnegative(),
  }),
})

export type SiteDto = z.infer<typeof siteSchema>
export type CreateSiteValues = z.infer<typeof createSiteSchema>
export type UpdateSiteValues = z.infer<typeof updateSiteSchema>
export type SitesRegistryStatus = z.infer<typeof sitesRegistryStatusSchema>
export type SitesRegistryQueryValues = z.infer<typeof sitesRegistryQuerySchema>
export type SiteRegistryRowDto = z.infer<typeof siteRegistryRowSchema>
export type SitesRegistryResponseDto = z.infer<
  typeof sitesRegistryResponseSchema
>
