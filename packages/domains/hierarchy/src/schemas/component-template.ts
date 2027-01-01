import { z } from "zod"

export const createComponentTemplateSchema = z.object({
  name: z.string().trim().min(1, "Component name is required").max(120),
  sortOrder: z.number().int().optional(),
})

export const updateComponentTemplateSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  sortOrder: z.number().int().optional(),
})

export const reorderComponentTemplatesSchema = z.object({
  orderedIds: z.array(z.string().min(1)).min(1),
})

export const componentTemplateSchema = z.object({
  id: z.string(),
  name: z.string(),
  sortOrder: z.number().int(),
  siteId: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export type ComponentTemplateDto = z.infer<typeof componentTemplateSchema>
export type CreateComponentTemplateValues = z.infer<
  typeof createComponentTemplateSchema
>
export type UpdateComponentTemplateValues = z.infer<
  typeof updateComponentTemplateSchema
>
export type ReorderComponentTemplatesValues = z.infer<
  typeof reorderComponentTemplatesSchema
>
