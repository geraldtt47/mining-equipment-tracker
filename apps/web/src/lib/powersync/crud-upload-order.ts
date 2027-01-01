export type PowerSyncCrudOperation = {
  op: string
  type: string
  id: string
  opData?: Record<string, unknown> | null
}

const POWER_SYNC_TABLE_ORDER: Record<string, number> = {
  inspections: 0,
  inspection_items: 1,
  inspection_photos: 2,
}

const POWER_SYNC_SUBMIT_BATCH_ORDER: Record<string, number> = {
  inspection_items: 0,
  inspection_photos: 1,
  inspections: 2,
}

function inspectionStatusFromOp(
  operation: PowerSyncCrudOperation
): string | undefined {
  const status = operation.opData?.status
  return typeof status === "string" && status.length > 0 ? status : undefined
}

function batchIncludesSubmitWithChildRows(
  crud: PowerSyncCrudOperation[]
): boolean {
  const hasSubmitHeader = crud.some(
    (operation) =>
      operation.type === "inspections" &&
      inspectionStatusFromOp(operation) === "SUBMITTED"
  )
  const hasChildRows = crud.some(
    (operation) =>
      operation.type === "inspection_items" ||
      operation.type === "inspection_photos"
  )

  return hasSubmitHeader && hasChildRows
}

export function sortPowerSyncCrudOperations<T extends PowerSyncCrudOperation>(
  crud: T[]
): T[] {
  const tableOrder = batchIncludesSubmitWithChildRows(crud)
    ? POWER_SYNC_SUBMIT_BATCH_ORDER
    : POWER_SYNC_TABLE_ORDER

  return [...crud].sort((left, right) => {
    const leftOrder = tableOrder[left.type] ?? 99
    const rightOrder = tableOrder[right.type] ?? 99
    return leftOrder - rightOrder
  })
}
