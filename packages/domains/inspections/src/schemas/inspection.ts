import { z } from "zod"

export const inspectionStatusSchema = z.enum(["DRAFT", "SUBMITTED"])

export type InspectionStatus = z.infer<typeof inspectionStatusSchema>

export const inspectionScoreSchema = z.number().int().min(0).max(6)

export const inspectionPhotoPhaseSchema = z.enum(["BEFORE", "AFTER"])

export type InspectionPhotoPhase = z.infer<typeof inspectionPhotoPhaseSchema>

export const inspectionItemInputSchema = z.object({
  componentId: z.string().min(1),
  score: inspectionScoreSchema,
  damageNotes: z.string().trim().max(4000).nullable().optional(),
})

export const inspectionPhotoInputSchema = z.object({
  id: z.string().min(1).optional(),
  componentId: z.string().min(1),
  phase: inspectionPhotoPhaseSchema.default("BEFORE"),
  storageKey: z.string(),
  thumbnailKey: z.string().min(1).nullable().optional(),
})

export const inspectionSchema = z.object({
  id: z.string(),
  cellId: z.string(),
  artisanId: z.string(),
  inspectionDate: z.string(),
  status: inspectionStatusSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
  items: z.array(
    z.object({
      id: z.string(),
      componentId: z.string(),
      score: inspectionScoreSchema,
      damageNotes: z.string().nullable(),
    })
  ),
  photos: z.array(
    z.object({
      id: z.string(),
      componentId: z.string(),
      phase: inspectionPhotoPhaseSchema,
      storageKey: z.string(),
      thumbnailKey: z.string().nullable(),
    })
  ),
})

export type InspectionDto = z.infer<typeof inspectionSchema>
export type InspectionItemInput = z.infer<typeof inspectionItemInputSchema>
export type InspectionPhotoInput = z.infer<typeof inspectionPhotoInputSchema>
