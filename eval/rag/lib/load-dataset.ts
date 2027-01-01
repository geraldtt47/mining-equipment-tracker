import fs from "node:fs/promises"
import { z } from "zod"
import type { GroundTruthPair } from "@ikrigel/ragas-lib-typescript"

export const conmonGoldenCaseSchema = z.object({
  id: z.string().min(1),
  question: z.string().min(1),
  expectedAnswer: z.string().min(1),
  tags: z.array(z.string()).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
  ragAnswer: z.string().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  sectionId: z.string().optional(),
  notes: z.string().optional(),
})

export const conmonGoldenFileSchema = z.object({
  version: z.number(),
  description: z.string().optional(),
  cases: z.array(conmonGoldenCaseSchema).min(1),
})

export type ConmonGoldenEntry = z.infer<typeof conmonGoldenCaseSchema>
export type ConmonGoldenFile = z.infer<typeof conmonGoldenFileSchema>

export async function loadGoldenDataset(
  filePath: string
): Promise<ConmonGoldenEntry[]> {
  const raw = await fs.readFile(filePath, "utf-8")
  const parsed: unknown = JSON.parse(raw)

  if (Array.isArray(parsed)) {
    return z.array(conmonGoldenCaseSchema).min(1).parse(parsed)
  }

  const file = conmonGoldenFileSchema.parse(parsed)
  return file.cases
}

export function toGroundTruthPairs(
  cases: ConmonGoldenEntry[]
): GroundTruthPair[] {
  return cases.map((entry) => {
    const {
      id,
      question,
      expectedAnswer,
      tags,
      metadata,
      dateFrom,
      dateTo,
      sectionId,
      notes,
    } = entry
    const mergedMetadata = {
      ...(metadata ?? {}),
      ...(dateFrom ? { dateFrom } : {}),
      ...(dateTo ? { dateTo } : {}),
      ...(sectionId ? { sectionId } : {}),
      ...(notes ? { notes } : {}),
    }

    return {
      id,
      question,
      expectedAnswer,
      tags,
      metadata:
        Object.keys(mergedMetadata).length > 0 ? mergedMetadata : undefined,
    }
  })
}
