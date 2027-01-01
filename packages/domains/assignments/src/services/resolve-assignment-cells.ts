/* oxlint-disable complexity -- assignment resolution migrated from legacy core */
/* oxlint-disable max-depth -- nested scope expansion preserved for parity */
import type { AssignmentDto } from "../schemas/assignment"
import type {
  CellType,
  FlotationCellDto,
  SectionDto,
  SiteDto,
} from "@repo/domain-hierarchy/schemas"

export type AssignmentWorkItemScope = "cell" | "section" | "site"

export type AssignmentWorkItem = {
  assignmentId: string
  userId: string
  siteId: string
  siteName: string
  sectionId: string
  sectionName: string
  cellId: string
  cellNumber: string
  cellType: CellType
  imageUrl: string | null
  worstScore: number | null
  lastInspectionDate: string | null
  scope: AssignmentWorkItemScope
}

export type AssignmentCellHeatMapEntry = {
  worstScore: number | null
  lastInspectionDate: string | null
}

export type ResolveAssignmentCellsInput = {
  assignments: AssignmentDto[]
  sites: SiteDto[]
  sections: SectionDto[]
  cells: FlotationCellDto[]
  heatMapByCellId?: Map<string, AssignmentCellHeatMapEntry>
  options?: {
    /** When false, site-level assignments are ignored (typical artisan view). */
    expandSiteAssignments?: boolean
    /** Limit resolution to a single artisan. */
    userId?: string
  }
}

function compareWorkItems(
  left: AssignmentWorkItem,
  right: AssignmentWorkItem
): number {
  const leftScore = left.worstScore ?? Number.POSITIVE_INFINITY
  const rightScore = right.worstScore ?? Number.POSITIVE_INFINITY

  if (leftScore !== rightScore) {
    return leftScore - rightScore
  }

  const siteCompare = left.siteName.localeCompare(right.siteName)
  if (siteCompare !== 0) {
    return siteCompare
  }

  return left.cellNumber.localeCompare(right.cellNumber, undefined, {
    numeric: true,
  })
}

function buildWorkItem(input: {
  assignment: AssignmentDto
  cell: FlotationCellDto
  site: SiteDto
  section: SectionDto
  scope: AssignmentWorkItemScope
  heatMapByCellId?: Map<string, AssignmentCellHeatMapEntry>
}): AssignmentWorkItem {
  const heatMapEntry = input.heatMapByCellId?.get(input.cell.id)

  return {
    assignmentId: input.assignment.id,
    userId: input.assignment.userId,
    siteId: input.site.id,
    siteName: input.site.name,
    sectionId: input.section.id,
    sectionName: input.section.name,
    cellId: input.cell.id,
    cellNumber: input.cell.cellNumber,
    cellType: input.cell.cellType,
    imageUrl: input.cell.imageUrl,
    worstScore: heatMapEntry?.worstScore ?? null,
    lastInspectionDate: heatMapEntry?.lastInspectionDate ?? null,
    scope: input.scope,
  }
}

function resolveAssignmentsForUser(input: {
  assignments: AssignmentDto[]
  sitesById: Map<string, SiteDto>
  sectionsById: Map<string, SectionDto>
  cellsBySectionId: Map<string, FlotationCellDto[]>
  cellsById: Map<string, FlotationCellDto>
  cellsBySiteId: Map<string, FlotationCellDto[]>
  heatMapByCellId?: Map<string, AssignmentCellHeatMapEntry>
  expandSiteAssignments: boolean
}): AssignmentWorkItem[] {
  const coveredCellIds = new Set<string>()
  const workItems: AssignmentWorkItem[] = []

  const cellAssignments = input.assignments.filter(
    (assignment) =>
      assignment.cellId !== null && assignment.cellId !== undefined
  )
  const sectionAssignments = input.assignments.filter(
    (assignment) =>
      assignment.sectionId !== null &&
      assignment.sectionId !== undefined &&
      (assignment.cellId === null || assignment.cellId === undefined)
  )
  const siteAssignments = input.assignments.filter(
    (assignment) =>
      (assignment.sectionId === null || assignment.sectionId === undefined) &&
      (assignment.cellId === null || assignment.cellId === undefined)
  )

  for (const assignment of cellAssignments) {
    const cell = assignment.cellId
      ? input.cellsById.get(assignment.cellId)
      : undefined
    const site = input.sitesById.get(assignment.siteId)
    const section = cell ? input.sectionsById.get(cell.sectionId) : undefined

    if (!cell || !site || !section) {
      continue
    }

    coveredCellIds.add(cell.id)
    workItems.push(
      buildWorkItem({
        assignment,
        cell,
        site,
        section,
        scope: "cell",
        heatMapByCellId: input.heatMapByCellId,
      })
    )
  }

  for (const assignment of sectionAssignments) {
    const site = input.sitesById.get(assignment.siteId)
    const section = assignment.sectionId
      ? input.sectionsById.get(assignment.sectionId)
      : undefined

    if (!site || !section) {
      continue
    }

    const sectionCells = input.cellsBySectionId.get(section.id) ?? []

    for (const cell of sectionCells) {
      if (coveredCellIds.has(cell.id)) {
        continue
      }

      coveredCellIds.add(cell.id)
      workItems.push(
        buildWorkItem({
          assignment,
          cell,
          site,
          section,
          scope: "section",
          heatMapByCellId: input.heatMapByCellId,
        })
      )
    }
  }

  if (input.expandSiteAssignments) {
    for (const assignment of siteAssignments) {
      const site = input.sitesById.get(assignment.siteId)

      if (!site) {
        continue
      }

      const siteCells = input.cellsBySiteId.get(site.id) ?? []

      for (const cell of siteCells) {
        if (coveredCellIds.has(cell.id)) {
          continue
        }

        const section = input.sectionsById.get(cell.sectionId)

        if (!section) {
          continue
        }

        coveredCellIds.add(cell.id)
        workItems.push(
          buildWorkItem({
            assignment,
            cell,
            site,
            section,
            scope: "site",
            heatMapByCellId: input.heatMapByCellId,
          })
        )
      }
    }
  }

  return workItems
}

export function resolveAssignmentCells(
  input: ResolveAssignmentCellsInput
): AssignmentWorkItem[] {
  const expandSiteAssignments = input.options?.expandSiteAssignments ?? true
  const filteredAssignments = input.options?.userId
    ? input.assignments.filter(
        (assignment) => assignment.userId === input.options?.userId
      )
    : input.assignments

  const sitesById = new Map(input.sites.map((site) => [site.id, site]))
  const sectionsById = new Map(
    input.sections.map((section) => [section.id, section])
  )
  const cellsById = new Map(input.cells.map((cell) => [cell.id, cell]))
  const cellsBySectionId = new Map<string, FlotationCellDto[]>()
  const cellsBySiteId = new Map<string, FlotationCellDto[]>()

  for (const cell of input.cells) {
    const section = sectionsById.get(cell.sectionId)

    if (!section) {
      continue
    }

    const sectionCells = cellsBySectionId.get(section.id) ?? []
    sectionCells.push(cell)
    cellsBySectionId.set(section.id, sectionCells)

    const siteCells = cellsBySiteId.get(section.siteId) ?? []
    siteCells.push(cell)
    cellsBySiteId.set(section.siteId, siteCells)
  }

  const assignmentsByUserId = new Map<string, AssignmentDto[]>()

  for (const assignment of filteredAssignments) {
    const userAssignments = assignmentsByUserId.get(assignment.userId) ?? []
    userAssignments.push(assignment)
    assignmentsByUserId.set(assignment.userId, userAssignments)
  }

  const workItems: AssignmentWorkItem[] = []

  for (const userAssignments of assignmentsByUserId.values()) {
    workItems.push(
      ...resolveAssignmentsForUser({
        assignments: userAssignments,
        sitesById,
        sectionsById,
        cellsBySectionId,
        cellsById,
        cellsBySiteId,
        heatMapByCellId: input.heatMapByCellId,
        expandSiteAssignments,
      })
    )
  }

  return workItems.sort(compareWorkItems)
}

export function getAssignmentUrgency(
  workItem: Pick<AssignmentWorkItem, "worstScore" | "lastInspectionDate">
): "critical" | "due" | "ok" {
  if (
    workItem.worstScore !== null &&
    workItem.worstScore !== undefined &&
    workItem.worstScore <= 2
  ) {
    return "critical"
  }

  if (!workItem.lastInspectionDate) {
    return "due"
  }

  const inspectionDate = new Date(workItem.lastInspectionDate)
  const daysSinceInspection =
    (Date.now() - inspectionDate.getTime()) / (1000 * 60 * 60 * 24)

  if (daysSinceInspection > 14) {
    return "due"
  }

  return "ok"
}
