export type SiteRosterSection = {
  name: string
  artisanNames: string[]
  artisanEmails: string[]
  primaryInspectorName: string | null
  primaryInspectorEmail: string | null
  cellNumbers: string[]
}

export type SiteRosterContext = {
  siteName: string
  siteSlug: string
  managerName: string | null
  managerEmail: string | null
  sections: SiteRosterSection[]
}

export function buildSiteRosterText(context: SiteRosterContext): string {
  const lines = [
    `Site: ${context.siteName}`,
    `Site slug: ${context.siteSlug}`,
    `Manager: ${context.managerName ?? "Unassigned"}${context.managerEmail ? ` (${context.managerEmail})` : ""}`,
    "",
    "Sections and personnel:",
  ]

  for (const section of context.sections) {
    const artisanList = section.artisanNames
      .map((name, index) => {
        const email = section.artisanEmails[index]
        return email ? `${name} <${email}>` : name
      })
      .join(", ")

    lines.push(`- ${section.name}:`)
    lines.push(`  Artisans: ${artisanList || "None"}`)
    lines.push(
      `  Primary inspector (conducts inspections): ${section.primaryInspectorName ?? "Unassigned"}${
        section.primaryInspectorEmail
          ? ` (${section.primaryInspectorEmail})`
          : ""
      }`
    )
    lines.push(`  Cells: ${section.cellNumbers.join(", ")}`)
  }

  return lines.join("\n")
}

export type CellAssignmentContext = {
  siteName: string
  siteSlug: string
  sectionName: string
  cellNumber: string
  cellType: string
  primaryInspectorName: string | null
  primaryInspectorEmail: string | null
  managerName: string | null
  lastSubmittedInspectionDate: string | null
  lastSubmittedInspectorName: string | null
}

export function buildCellAssignmentText(
  context: CellAssignmentContext
): string {
  return [
    `Cell assignment: ${context.cellNumber}`,
    `Site: ${context.siteName} (${context.siteSlug})`,
    `Section: ${context.sectionName}`,
    `Cell type: ${context.cellType}`,
    `Site manager: ${context.managerName ?? "Unassigned"}`,
    `Primary inspecting artisan: ${context.primaryInspectorName ?? "Unassigned"}${
      context.primaryInspectorEmail ? ` (${context.primaryInspectorEmail})` : ""
    }`,
    context.lastSubmittedInspectionDate
      ? `Last submitted inspection: ${context.lastSubmittedInspectionDate}${
          context.lastSubmittedInspectorName
            ? ` by ${context.lastSubmittedInspectorName}`
            : ""
        }`
      : "Last submitted inspection: None recorded",
  ].join("\n")
}
