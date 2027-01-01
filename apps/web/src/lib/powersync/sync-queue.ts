import type { PowerSyncDatabase } from "@powersync/web"

export type PendingCrudRow = {
  clientId: number
  operation: string
  table: string
  recordId: string
  label: string
  summary: string
  inspectionId: string | null
  cellId: string | null
  linkHref: string | null
  timestamp: string | null
}

type PsCrudRawRow = {
  id: string
  tx_id?: number
  data: string
}

type PsCrudPayload = {
  op: string
  type: string
  id: string
  data?: Record<string, unknown>
  old?: Record<string, unknown>
}

function formatComponentLabel(componentId: string): string {
  const normalized = componentId.replace(/[-_]/g, " ").trim()
  if (normalized.length === 0) {
    return "Component"
  }

  return normalized.charAt(0).toUpperCase() + normalized.slice(1)
}

function operationLabel(operation: string): string {
  switch (operation.toUpperCase()) {
    case "PUT":
      return "Create"
    case "PATCH":
      return "Update"
    case "DELETE":
      return "Delete"
    default:
      return operation
  }
}

async function resolveCellNumber(
  database: PowerSyncDatabase,
  cellId: string | null,
  cache: Map<string, string | null>
): Promise<string | null> {
  if (cellId === null) {
    return null
  }

  if (cache.has(cellId)) {
    return cache.get(cellId) ?? null
  }

  const row = (await database.getOptional(
    `SELECT cell_number FROM flotation_cells WHERE id = ?`,
    [cellId]
  )) as { cell_number?: string } | null

  const cellNumber = row?.cell_number ?? null
  cache.set(cellId, cellNumber)
  return cellNumber
}

async function resolveComponentLabel(
  database: PowerSyncDatabase,
  componentId: string | null,
  cache: Map<string, string>
): Promise<string> {
  if (componentId === null) {
    return "Component"
  }

  const cachedLabel = cache.get(componentId)
  if (cachedLabel) {
    return cachedLabel
  }

  const row = (await database.getOptional(
    `SELECT name FROM component_templates WHERE id = ?`,
    [componentId]
  )) as { name?: string } | null

  const label =
    typeof row?.name === "string" && row.name.trim().length > 0
      ? row.name.trim()
      : formatComponentLabel(componentId)

  cache.set(componentId, label)
  return label
}

export function humanizeCrudRow(input: {
  clientId: number
  operation: string
  table: string
  recordId: string
  opData?: Record<string, unknown>
  cellId?: string | null
  cellNumber?: string | null
  componentLabel?: string | null
  inspectionId?: string | null
}): Pick<PendingCrudRow, "label" | "summary" | "inspectionId" | "cellId" | "linkHref" | "timestamp"> {
  const cellId = input.cellId ?? null
  const inspectionId = input.inspectionId ?? null
  const opData = input.opData ?? {}
  const timestamp =
    typeof opData.updated_at === "string"
      ? opData.updated_at
      : typeof opData.created_at === "string"
        ? opData.created_at
        : null

  const cellLabel = input.cellNumber ?? cellId ?? "Unknown cell"
  let summary = `${operationLabel(input.operation)} ${input.table.replace(/_/g, " ")}`

  if (input.table === "inspections") {
    const status = typeof opData.status === "string" ? opData.status : null
    summary =
      status === "SUBMITTED"
        ? "Submit inspection for upload"
        : "Update inspection draft"
  } else if (input.table === "inspection_items") {
    const score = typeof opData.score === "number" ? opData.score : null
    const componentLabel = input.componentLabel ?? "Component"
    summary =
      score === null
        ? `${componentLabel} notes or score`
        : `${componentLabel} score set to ${score}`
  } else if (input.table === "inspection_photos") {
    const componentLabel = input.componentLabel ?? "Component"
    summary = `Photo evidence for ${componentLabel}`
  }

  const linkHref = cellId !== null ? null : "/artisan/assignments"

  return {
    label: cellLabel,
    summary,
    inspectionId,
    cellId,
    linkHref,
    timestamp,
  }
}

async function resolveInspectionContext(
  database: PowerSyncDatabase,
  inspectionId: string
): Promise<{ cellId: string | null; inspectionId: string }> {
  const row = (await database.getOptional(
    `SELECT id, cell_id FROM inspections WHERE id = ?`,
    [inspectionId]
  )) as { id?: string; cell_id?: string } | null

  return {
    inspectionId,
    cellId: row?.cell_id ?? null,
  }
}

async function resolveItemContext(
  database: PowerSyncDatabase,
  itemId: string
): Promise<{
  cellId: string | null
  inspectionId: string | null
  componentId: string | null
}> {
  const row = (await database.getOptional(
    `SELECT inspection_id, component_id FROM inspection_items WHERE id = ?`,
    [itemId]
  )) as { inspection_id?: string; component_id?: string } | null

  if (!row?.inspection_id) {
    return { cellId: null, inspectionId: null, componentId: row?.component_id ?? null }
  }

  const inspection = await resolveInspectionContext(database, row.inspection_id)
  return {
    cellId: inspection.cellId,
    inspectionId: inspection.inspectionId,
    componentId: row.component_id ?? null,
  }
}

async function resolvePhotoContext(
  database: PowerSyncDatabase,
  photoId: string
): Promise<{
  cellId: string | null
  inspectionId: string | null
  componentId: string | null
}> {
  const row = (await database.getOptional(
    `SELECT inspection_id, component_id FROM inspection_photos WHERE id = ?`,
    [photoId]
  )) as { inspection_id?: string; component_id?: string } | null

  if (!row?.inspection_id) {
    return { cellId: null, inspectionId: null, componentId: row?.component_id ?? null }
  }

  const inspection = await resolveInspectionContext(database, row.inspection_id)
  return {
    cellId: inspection.cellId,
    inspectionId: inspection.inspectionId,
    componentId: row.component_id ?? null,
  }
}

export async function listPendingCrudRows(database: PowerSyncDatabase): Promise<PendingCrudRow[]> {
  const rawRows = (await database.getAll(
    `SELECT id, tx_id, data FROM ps_crud ORDER BY id ASC`
  )) as PsCrudRawRow[]

  const pendingRows: PendingCrudRow[] = []
  const cellNumberCache = new Map<string, string | null>()
  const componentLabelCache = new Map<string, string>()

  for (const rawRow of rawRows) {
    const payload = JSON.parse(rawRow.data) as PsCrudPayload
    const clientId = Number.parseInt(rawRow.id, 10)
    const opData = payload.data ?? {}

    let cellId: string | null = null
    let inspectionId: string | null = null
    let componentId: string | null = null

    if (payload.type === "inspections") {
      const context = await resolveInspectionContext(database, payload.id)
      cellId = context.cellId
      inspectionId = context.inspectionId
    } else if (payload.type === "inspection_items") {
      const context = await resolveItemContext(database, payload.id)
      cellId = context.cellId
      inspectionId = context.inspectionId
      componentId = context.componentId
    } else if (payload.type === "inspection_photos") {
      const context = await resolvePhotoContext(database, payload.id)
      cellId = context.cellId
      inspectionId = context.inspectionId
      componentId = context.componentId
    }

    if (payload.type === "inspections" && typeof opData.cell_id === "string") {
      cellId = opData.cell_id
      inspectionId = payload.id
    }

    if (typeof opData.component_id === "string") {
      componentId = opData.component_id
    }

    const cellNumber = await resolveCellNumber(database, cellId, cellNumberCache)
    const componentLabel = await resolveComponentLabel(database, componentId, componentLabelCache)

    const humanized = humanizeCrudRow({
      clientId,
      operation: payload.op,
      table: payload.type,
      recordId: payload.id,
      opData,
      cellId,
      cellNumber,
      componentLabel,
      inspectionId,
    })

    pendingRows.push({
      clientId,
      operation: payload.op,
      table: payload.type,
      recordId: payload.id,
      label: humanized.label,
      summary: humanized.summary,
      inspectionId: humanized.inspectionId,
      cellId: humanized.cellId,
      linkHref: humanized.linkHref,
      timestamp: humanized.timestamp,
    })
  }

  return pendingRows
}
