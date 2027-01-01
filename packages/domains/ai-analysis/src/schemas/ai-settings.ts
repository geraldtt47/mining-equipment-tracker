import { z } from "zod"

export const vectorizationStatusSchema = z.enum([
  "IDLE",
  "QUEUED",
  "PROCESSING",
  "COMPLETED",
])

export const organizationAiSettingSchema = z.object({
  aiEnabled: z.boolean(),
  analysisModel: z.string(),
  embeddingModel: z.string(),
  vectorizationStatus: vectorizationStatusSchema,
  vectorizationDone: z.number(),
  vectorizationTotal: z.number().nullable(),
  lastVectorizedAt: z.string().nullable(),
  scheduledAt: z.string().nullable(),
})

export const updateAiSettingsSchema = z.object({
  scheduledAt: z.string().datetime().nullable().optional(),
  aiEnabled: z.boolean().optional(),
  analysisModel: z.string().optional(),
})

export const activateAiSchema = z
  .object({
    mode: z.enum(["now", "schedule"]),
    scheduledAt: z.string().datetime().optional(),
  })
  .superRefine((values, context) => {
    if (values.mode === "schedule" && !values.scheduledAt) {
      context.addIssue({
        code: "custom",
        message: "scheduledAt is required when mode is schedule",
        path: ["scheduledAt"],
      })
    }
  })

export const aiQuerySchema = z.object({
  query: z.string().trim().min(1).max(4000),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  sectionId: z.string().optional(),
})

export const aiChartSchema = z.object({
  label: z.string(),
  type: z.enum(["bar", "line", "pie"]),
  labels: z.array(z.string()),
  values: z.array(z.number()),
})

export const aiQuerySourceSchema = z.object({
  inspectionId: z.string(),
  cellNumber: z.string(),
  sectionName: z.string(),
  inspectionDate: z.string(),
  snippet: z.string(),
})

export const aiQueryResponseSchema = z.object({
  answer: z.string(),
  charts: z.array(aiChartSchema).optional(),
  sources: z.array(aiQuerySourceSchema).optional(),
})

export const activateAiResponseSchema = z.object({
  status: z.literal("QUEUED"),
})

export type VectorizationStatus = z.infer<typeof vectorizationStatusSchema>
export type OrganizationAiSettingDto = z.infer<
  typeof organizationAiSettingSchema
>
export type UpdateAiSettingsValues = z.infer<typeof updateAiSettingsSchema>
export type ActivateAiValues = z.infer<typeof activateAiSchema>
export type AiQueryValues = z.infer<typeof aiQuerySchema>
export type AiQueryResponseDto = z.infer<typeof aiQueryResponseSchema>
export type AiChartDto = z.infer<typeof aiChartSchema>
export type AiQuerySourceDto = z.infer<typeof aiQuerySourceSchema>
