import type { PowerSyncDatabase } from "@powersync/web"

import { sortPowerSyncCrudOperations } from "./crud-upload-order"
import {
  getInspectionById,
  getInspectionItems,
  getInspectionPhotos,
  type InspectionRow,
} from "./inspection-repo"

export type InspectionCrudOperation = {
  op: string
  type: string
  id: string
  opData?: Record<string, unknown> | null
}

function inspectionRowToCrudOperation(
  inspection: InspectionRow
): InspectionCrudOperation {
  return {
    op: "PUT",
    type: "inspections",
    id: inspection.id,
    opData: {
      cell_id: inspection.cell_id,
      artisan_id: inspection.artisan_id,
      inspection_date: inspection.inspection_date,
      status: inspection.status,
      organization_id: inspection.organization_id,
      created_at: inspection.created_at,
      updated_at: inspection.updated_at,
    },
  }
}

export async function buildInspectionHeaderCrud(
  database: PowerSyncDatabase,
  inspectionId: string
): Promise<InspectionCrudOperation | null> {
  const inspection = await getInspectionById(database, inspectionId)
  if (!inspection) {
    return null
  }

  return inspectionRowToCrudOperation(inspection)
}

export async function buildInspectionDraftCrudBatch(
  database: PowerSyncDatabase,
  inspectionId: string
): Promise<InspectionCrudOperation[]> {
  const inspection = await getInspectionById(database, inspectionId)
  if (!inspection) {
    throw new Error("Inspection draft not found locally")
  }

  const [items, photos] = await Promise.all([
    getInspectionItems(database, inspectionId),
    getInspectionPhotos(database, inspectionId),
  ])

  return sortPowerSyncCrudOperations([
    inspectionRowToCrudOperation(inspection),
    ...items.map((item) => ({
      op: "PUT" as const,
      type: "inspection_items",
      id: item.id,
      opData: {
        inspection_id: item.inspection_id,
        component_id: item.component_id,
        score: item.score,
        damage_notes: item.damage_notes,
      },
    })),
    ...photos.map((photo) => ({
      op: "PUT" as const,
      type: "inspection_photos",
      id: photo.id,
      opData: {
        inspection_id: photo.inspection_id,
        component_id: photo.component_id,
        phase: photo.phase,
        storage_key: photo.storage_key,
        thumbnail_key: photo.thumbnail_key,
      },
    })),
  ])
}

async function resolveInspectionIdForChildOp(
  database: PowerSyncDatabase,
  operation: InspectionCrudOperation
): Promise<string | null> {
  const inspectionIdFromOpData = operation.opData?.inspection_id
  if (
    typeof inspectionIdFromOpData === "string" &&
    inspectionIdFromOpData.length > 0
  ) {
    return inspectionIdFromOpData
  }

  if (operation.type === "inspection_items") {
    const itemRow = (await database.getOptional(
      `SELECT inspection_id FROM inspection_items WHERE id = ?`,
      [operation.id]
    )) as { inspection_id?: string } | null
    return itemRow?.inspection_id ?? null
  }

  if (operation.type === "inspection_photos") {
    const photoRow = (await database.getOptional(
      `SELECT inspection_id FROM inspection_photos WHERE id = ?`,
      [operation.id]
    )) as { inspection_id?: string } | null
    return photoRow?.inspection_id ?? null
  }

  return null
}

function readCrudScore(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value
  }

  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) {
      return parsed
    }
  }

  return undefined
}

/**
 * Score taps are queued as a partial patch (`{ score }`) on the local item id.
 * After a sync checkpoint that id may not exist on the server, and the patch
 * then has no component to update. Fill the patch from the local row, or drop
 * it when that row is already gone, so the upload queue can finish.
 */
export async function hydratePartialInspectionItemOps(
  database: PowerSyncDatabase,
  crud: InspectionCrudOperation[]
): Promise<InspectionCrudOperation[]> {
  const hydrated: InspectionCrudOperation[] = []

  for (const operation of crud) {
    if (operation.type !== "inspection_items" || operation.op === "DELETE") {
      hydrated.push(operation)
      continue
    }

    const inspectionId = operation.opData?.inspection_id
    const componentId = operation.opData?.component_id
    const hasComponentIdentity =
      typeof inspectionId === "string" &&
      inspectionId.length > 0 &&
      typeof componentId === "string" &&
      componentId.length > 0

    if (hasComponentIdentity) {
      hydrated.push(operation)
      continue
    }

    const itemRow = (await database.getOptional(
      `SELECT inspection_id, component_id, score, damage_notes FROM inspection_items WHERE id = ?`,
      [operation.id]
    )) as {
      inspection_id?: string
      component_id?: string
      score?: number
      damage_notes?: string | null
    } | null

    if (!itemRow?.inspection_id || !itemRow.component_id) {
      continue
    }

    const patchedScore = readCrudScore(operation.opData?.score)
    hydrated.push({
      op: "PUT",
      type: operation.type,
      id: operation.id,
      opData: {
        inspection_id: itemRow.inspection_id,
        component_id: itemRow.component_id,
        score: patchedScore ?? itemRow.score ?? 0,
        damage_notes:
          operation.opData && "damage_notes" in operation.opData
            ? operation.opData.damage_notes
            : (itemRow.damage_notes ?? null),
      },
    })
  }

  return hydrated
}

function batchIncludesInspectionMutation(
  crud: InspectionCrudOperation[],
  inspectionId: string
): boolean {
  return crud.some(
    (operation) =>
      operation.type === "inspections" &&
      operation.id === inspectionId &&
      operation.op !== "DELETE"
  )
}

/**
 * PowerSync can dequeue child rows (items/photos) before the parent inspection PUT.
 * Prepend local inspection headers so every upload path satisfies FK order on Postgres.
 */
export async function prependMissingInspectionHeaders(
  database: PowerSyncDatabase,
  crud: InspectionCrudOperation[],
  artisanId?: string | null
): Promise<InspectionCrudOperation[]> {
  const childInspectionIds = new Set<string>()

  for (const operation of crud) {
    if (
      operation.type !== "inspection_items" &&
      operation.type !== "inspection_photos"
    ) {
      continue
    }

    const inspectionId = await resolveInspectionIdForChildOp(
      database,
      operation
    )
    if (inspectionId) {
      childInspectionIds.add(inspectionId)
    }
  }

  const missingInspectionIds = [...childInspectionIds].filter(
    (inspectionId) => !batchIncludesInspectionMutation(crud, inspectionId)
  )

  if (missingInspectionIds.length === 0) {
    return crud
  }

  const headerOperations: InspectionCrudOperation[] = []
  for (const inspectionId of missingInspectionIds) {
    const headerOperation = await buildInspectionHeaderCrud(
      database,
      inspectionId
    )
    if (!headerOperation) {
      continue
    }

    if (
      artisanId &&
      headerOperation.opData?.artisan_id &&
      headerOperation.opData.artisan_id !== artisanId
    ) {
      continue
    }

    headerOperations.push(headerOperation)
  }

  if (headerOperations.length === 0) {
    return crud
  }

  return sortPowerSyncCrudOperations([...headerOperations, ...crud])
}
