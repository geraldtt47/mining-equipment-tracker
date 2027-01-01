import { getConditionLabel } from "@repo/domain-inspections/services"

export type EmbeddingInspectionItem = {
  score: number
  damageNotes: string | null
  component: { name: string }
}

export type EmbeddingInspectionContext = {
  inspectionDate: Date | string
  status: "DRAFT" | "SUBMITTED"
  cell: {
    cellNumber: string
    cellType: string
    section: {
      name: string
      site: { name: string; slug: string }
    }
  }
  artisan: { name: string; email: string }
  manager?: { name: string; email: string } | null
  items: EmbeddingInspectionItem[]
}

export function buildInspectionEmbeddingText(
  inspection: EmbeddingInspectionContext
): string {
  const inspectionDate =
    inspection.inspectionDate instanceof Date
      ? inspection.inspectionDate.toISOString().slice(0, 10)
      : inspection.inspectionDate.slice(0, 10)

  const header = [
    `Site: ${inspection.cell.section.site.name}`,
    `Site slug: ${inspection.cell.section.site.slug}`,
    `Section: ${inspection.cell.section.name}`,
    `Cell: ${inspection.cell.cellNumber} (${inspection.cell.cellType})`,
    `Inspection date: ${inspectionDate}`,
    `Status: ${inspection.status}`,
    inspection.status === "SUBMITTED"
      ? `Submitted on: ${inspectionDate}`
      : "Submitted on: Not yet submitted (draft)",
    `Inspector: ${inspection.artisan.name} (${inspection.artisan.email})`,
    inspection.manager
      ? `Site manager: ${inspection.manager.name} (${inspection.manager.email})`
      : "Site manager: Unassigned",
  ].join("\n")

  const componentLines = [...inspection.items]
    .sort((left, right) => left.score - right.score)
    .map((item) => {
      const label = getConditionLabel(item.score)
      const notes = item.damageNotes?.trim()
      const notesSuffix = notes ? ` — notes: ${notes}` : ""
      return `- ${item.component.name}: score ${item.score} (${label})${notesSuffix}`
    })

  return `${header}\nComponents:\n${componentLines.join("\n")}`
}
