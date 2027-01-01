const inspectionSyncChains = new Map<string, Promise<unknown>>()

/** Serialize draft upload/presign work per inspection to avoid racing CRUD batches. */
export function runWithInspectionSyncLock<T>(
  inspectionId: string,
  operation: () => Promise<T>
): Promise<T> {
  const previous = inspectionSyncChains.get(inspectionId) ?? Promise.resolve()
  const next = previous
    .catch(() => undefined)
    .then(operation)

  inspectionSyncChains.set(inspectionId, next)

  return next.finally(() => {
    if (inspectionSyncChains.get(inspectionId) === next) {
      inspectionSyncChains.delete(inspectionId)
    }
  }) as Promise<T>
}
