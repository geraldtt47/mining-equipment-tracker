import { z } from "zod"

export const createSectionSchema = z.object({
  name: z.string().trim().min(1, "Section name is required").max(120),
  description: z.string().trim().max(2000).optional(),
  sortOrder: z.number().int().optional(),
})

export const updateSectionSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  sortOrder: z.number().int().optional(),
})

export const sectionSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  sortOrder: z.number().int(),
  siteId: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export type SectionDto = z.infer<typeof sectionSchema>
export type CreateSectionValues = z.infer<typeof createSectionSchema>
export type UpdateSectionValues = z.infer<typeof updateSectionSchema>
