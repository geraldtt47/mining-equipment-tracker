import { z } from "zod"

export const createAssignmentSchema = z
  .object({
    userId: z.string().min(1),
    siteId: z.string().min(1),
    sectionId: z.string().min(1).optional(),
    cellId: z.string().min(1).optional(),
  })
  .superRefine((values, context) => {
    if (values.cellId && !values.sectionId) {
      context.addIssue({
        code: "custom",
        message: "sectionId is required when cellId is set",
        path: ["sectionId"],
      })
    }
  })

export const assignmentQuerySchema = z.object({
  siteId: z.string().optional(),
  userId: z.string().optional(),
})

export const assignmentSchema = z.object({
  id: z.string(),
  scopeKey: z.string(),
  userId: z.string(),
  siteId: z.string(),
  sectionId: z.string().nullable(),
  cellId: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export function buildAssignmentScopeKey(input: {
  userId: string
  siteId: string
  sectionId?: string | null
  cellId?: string | null
}): string {
  return [
    input.userId,
    input.siteId,
    input.sectionId ?? "",
    input.cellId ?? "",
  ].join("|")
}

export type AssignmentDto = z.infer<typeof assignmentSchema>
export type CreateAssignmentValues = z.infer<typeof createAssignmentSchema>
