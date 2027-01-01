export type AnalysisContextSource = {
  sourceType: "inspection" | "knowledge"
  distance: number
  inspectionId?: string
  knowledgeChunkId?: string
  title?: string
  category?: string
  cellNumber?: string
  sectionName?: string
  inspectionDate?: string
  snippet: string
}
