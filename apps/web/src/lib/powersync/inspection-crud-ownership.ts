import type { PowerSyncDatabase } from "@powersync/web"

import { getInspectionById } from "./inspection-repo"
import type { InspectionCrudOperation } from "./inspection-crud-batch"

export const FOREIGN_INSPECTION_UPLOAD_ERROR = "Cannot mutate another artisan's inspection"

type PsCrudPayload = {
  op?: string
  type?: string
  id?: string
  data?: Record<string, unknown>
}

export type CrudOwnershipSplit = {
  owned: InspectionCrudOperation[]
  foreign: InspectionCrudOperation[]
}

export function isForeignInspectionUploadError(message: string): boolean {
  return message.includes(FOREIGN_INSPECTION_UPLOAD_ERROR)
}

export function parseForeignUploadErrorRecords(
  errorMessage: string
): { type: string; id: string }[] {
  const records: { type: string; id: string }[] = []

  for (const segment of errorMessage.split(";")) {
    const trimmedSegment = segment.trim()
    const separatorIndex = trimmedSegment.indexOf(":")
    if (separatorIndex <= 0) {
      continue
    }

    const type = trimmedSegment.slice(0, separatorIndex).trim()
    const remainder = trimmedSegment.slice(separatorIndex + 1).trim()
    const recordIdEnd = remainder.indexOf(":")
    const recordId =
      recordIdEnd > 0 ? remainder.slice(0, recordIdEnd).trim() : remainder.trim()

    if (
      (type === "inspections" || type === "inspection_items" || type === "inspection_photos") &&
      recordId.length > 0 &&
      remainder.includes(FOREIGN_INSPECTION_UPLOAD_ERROR)
    ) {
      records.push({ type, id: recordId })
    }
  }

  return records
}

async function resolveInspectionIdForOperation(
  database: PowerSyncDatabase,
  operation: InspectionCrudOperation
): Promise<string | null> {
  if (operation.type === "inspections") {
    return operation.id
  }

  const inspectionIdFromOpData = operation.opData?.inspection_id
  if (typeof inspectionIdFromOpData === "string" && inspectionIdFromOpData.length > 0) {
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

async function isInspectionOwnedByArtisan(
  database: PowerSyncDatabase,
  inspectionId: string,
  artisanId: string
): Promise<boolean> {
  const inspection = await getInspectionById(database, inspectionId)
  if (!inspection) {
    return false
  }

  return inspection.artisan_id === artisanId
}

export async function isCrudOperationOwnedByArtisan(
  database: PowerSyncDatabase,
  operation: InspectionCrudOperation,
  artisanId: string
): Promise<boolean> {
  const inspectionId = await resolveInspectionIdForOperation(database, operation)
  if (!inspectionId) {
    return false
  }

  return isInspectionOwnedByArtisan(database, inspectionId, artisanId)
}

export async function splitCrudByArtisanOwnership(
  database: PowerSyncDatabase,
  crud: InspectionCrudOperation[],
  artisanId: string
): Promise<CrudOwnershipSplit> {
  const owned: InspectionCrudOperation[] = []
  const foreign: InspectionCrudOperation[] = []

  for (const operation of crud) {
    const isOwned = await isCrudOperationOwnedByArtisan(database, operation, artisanId)
    if (isOwned) {
      owned.push(operation)
    } else {
      foreign.push(operation)
    }
  }

  return { owned, foreign }
}

async function deletePendingCrudRows(
  database: PowerSyncDatabase,
  predicate: (payload: PsCrudPayload) => boolean
): Promise<number> {
  const rawRows = (await database.getAll(
    `SELECT id, data FROM ps_crud ORDER BY id ASC`
  )) as { id: string; data: string }[]

  let removedCount = 0

  for (const rawRow of rawRows) {
    let payload: PsCrudPayload
    try {
      payload = JSON.parse(rawRow.data) as PsCrudPayload
    } catch {
      continue
    }

    if (!predicate(payload)) {
      continue
    }

    await database.execute(`DELETE FROM ps_crud WHERE id = ?`, [rawRow.id])
    removedCount += 1
  }

  return removedCount
}

export async function purgePendingCrudRecords(
  database: PowerSyncDatabase,
  records: { type: string; id: string }[]
): Promise<number> {
  if (records.length === 0) {
    return 0
  }

  const recordKeys = new Set(records.map((record) => `${record.type}:${record.id}`))

  return deletePendingCrudRows(database, (payload) => {
    const table = payload.type
    const recordId = payload.id
    if (typeof table !== "string" || typeof recordId !== "string") {
      return false
    }

    return recordKeys.has(`${table}:${recordId}`)
  })
}

export async function purgeForeignInspectionCrud(
  database: PowerSyncDatabase,
  artisanId: string
): Promise<number> {
  const rawRows = (await database.getAll(
    `SELECT id, data FROM ps_crud ORDER BY id ASC`
  )) as { id: string; data: string }[]

  const foreignRowIds: string[] = []

  for (const rawRow of rawRows) {
    let payload: PsCrudPayload
    try {
      payload = JSON.parse(rawRow.data) as PsCrudPayload
    } catch {
      continue
    }

    const table = payload.type
    const recordId = payload.id
    if (typeof table !== "string" || typeof recordId !== "string") {
      continue
    }

    if (
      table !== "inspections" &&
      table !== "inspection_items" &&
      table !== "inspection_photos"
    ) {
      continue
    }

    const operation: InspectionCrudOperation = {
      op: payload.op ?? "PUT",
      type: table,
      id: recordId,
      opData: payload.data ?? null,
    }

    const isOwned = await isCrudOperationOwnedByArtisan(database, operation, artisanId)
    if (!isOwned) {
      foreignRowIds.push(rawRow.id)
    }
  }

  for (const rowId of foreignRowIds) {
    await database.execute(`DELETE FROM ps_crud WHERE id = ?`, [rowId])
  }

  return foreignRowIds.length
}
