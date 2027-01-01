import { z } from "zod"

export const DEFAULT_INSPECTION_EVIDENCE_REQUIREMENTS = {
  requireBeforePhoto: true,
  requireAfterPhoto: true,
} as const

export const inspectionEvidenceRequirementsSchema = z.object({
  requireBeforePhoto: z
    .boolean()
    .default(DEFAULT_INSPECTION_EVIDENCE_REQUIREMENTS.requireBeforePhoto),
  requireAfterPhoto: z
    .boolean()
    .default(DEFAULT_INSPECTION_EVIDENCE_REQUIREMENTS.requireAfterPhoto),
})

export type InspectionEvidenceRequirements = z.infer<
  typeof inspectionEvidenceRequirementsSchema
>
