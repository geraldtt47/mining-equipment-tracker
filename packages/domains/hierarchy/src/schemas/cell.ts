import { z } from "zod"

export const cellTypeSchema = z.enum(["STANDARD", "MECHANICAL", "PNEUMATIC"])

export type CellType = z.infer<typeof cellTypeSchema>

export const cellTypeLabels: Record<CellType, string> = {
  STANDARD: "Standard Cell",
  MECHANICAL: "Mechanical Cell",
  PNEUMATIC: "Pneumatic Cell",
}

export function parseCellTypeLabel(value: string | undefined): CellType {
  const normalized = (value ?? "").trim().toLowerCase()

  if (normalized.includes("mechanical")) {
    return "MECHANICAL"
  }

  if (normalized.includes("pneumatic")) {
    return "PNEUMATIC"
  }

  return "STANDARD"
}

export const createCellSchema = z.object({
  cellNumber: z.string().trim().min(1, "Cell name is required").max(80),
  cellType: cellTypeSchema.default("STANDARD"),
  description: z.string().trim().max(2000).optional(),
  imageUrl: z.string().trim().max(2048).optional(),
  artisanIds: z.array(z.string().min(1)).optional(),
})

export const updateCellSchema = z.object({
  cellNumber: z.string().trim().min(1).max(80).optional(),
  cellType: cellTypeSchema.optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  imageUrl: z.string().trim().max(2048).nullable().optional(),
  artisanIds: z.array(z.string().min(1)).optional(),
})

export const cellQuerySchema = z.object({
  search: z.string().optional(),
  cellType: cellTypeSchema.optional(),
})

export const flotationCellSchema = z.object({
  id: z.string(),
  cellNumber: z.string(),
  cellType: cellTypeSchema,
  description: z.string().nullable(),
  imageUrl: z.string().nullable(),
  sectionId: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export type FlotationCellDto = z.infer<typeof flotationCellSchema>
export type CreateCellValues = z.infer<typeof createCellSchema>
export type UpdateCellValues = z.infer<typeof updateCellSchema>
