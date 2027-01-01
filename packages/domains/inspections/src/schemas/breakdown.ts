import { z } from "zod"

export const createBreakdownReportSchema = z
  .object({
    cellId: z.string().min(1),
    componentId: z.string().min(1).optional(),
    breakdownType: z.string().trim().min(1).max(80),
    description: z.string().trim().min(1).max(4000),
    startedAt: z.iso.datetime(),
    endedAt: z.iso.datetime(),
    fitterName: z.string().trim().min(1).max(120),
    spareAvailability: z.string().trim().min(1).max(200),
    photoKeys: z.array(z.string().min(1)).optional(),
  })
  .refine(
    (value) =>
      new Date(value.endedAt).getTime() >= new Date(value.startedAt).getTime(),
    { message: "Incident end must be after start", path: ["endedAt"] }
  )

export const mediaPresignSchema = z.object({
  filename: z.string().trim().min(1).max(200),
  contentType: z.enum(["image/webp", "image/jpeg"]),
  purpose: z.enum(["inspection", "breakdown"]),
  inspectionId: z.string().min(1).optional(),
  componentId: z.string().min(1).optional(),
  breakdownReportId: z.string().min(1).optional(),
})

export const mediaViewSchema = z.object({
  storageKey: z.string().trim().min(1).max(500),
})

export const breakdownReportSchema = z.object({
  id: z.string(),
  cellId: z.string(),
  componentId: z.string().nullable(),
  reportedById: z.string(),
  breakdownType: z.string(),
  description: z.string(),
  startedAt: z.string(),
  endedAt: z.string(),
  fitterName: z.string(),
  spareAvailability: z.string(),
  photoKeys: z.array(z.string()),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export type CreateBreakdownReportValues = z.infer<
  typeof createBreakdownReportSchema
>
export type BreakdownReportDto = z.infer<typeof breakdownReportSchema>
export type MediaPresignValues = z.infer<typeof mediaPresignSchema>
export type MediaViewValues = z.infer<typeof mediaViewSchema>
