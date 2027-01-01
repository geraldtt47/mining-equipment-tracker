import type { PowerSyncDatabase } from "@powersync/web"

import { deleteLocalPhoto } from "./photo-store"
import type { ComponentTemplateDto } from "@repo/domain-hierarchy/schemas"
import { apiRequest } from "@repo/shared/http"

export type InspectionRow = {
  id: string
  cell_id: string
  artisan_id: string
  inspection_date: string
  status: "DRAFT" | "SUBMITTED"
  organization_id: string
  created_at: string
  updated_at: string
}

export type InspectionItemRow = {
  id: string
  inspection_id: string
  component_id: string
  score: number
  damage_notes: string | null
}

export type InspectionPhotoRow = {
  id: string
  inspection_id: string
  component_id: string
  phase: "BEFORE" | "AFTER"
  storage_key: string
  thumbnail_key: string | null
}

function nowIso(): string {
  return new Date().toISOString()
}

export function readStoredScore(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value
  }

  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) {
      return parsed
    }
  }

  return 0
}

/**
 * A sync checkpoint can replace the local sheet with score 0 while the buttons
 * still show the tap, or the server can hold the saved score the local row lost.
 * Keep a real score from the screen, then from the server, ahead of that 0.
 */
export function keepVisibleScores(input: {
  currentItems: InspectionItemRow[]
  nextItems: InspectionItemRow[]
  serverItems: InspectionItemRow[]
}): InspectionItemRow[] {
  return input.nextItems.map((item) => {
    const currentItem = input.currentItems.find(
      (candidate) => candidate.component_id === item.component_id
    )
    const serverItem = input.serverItems.find(
      (candidate) => candidate.component_id === item.component_id
    )
    const nextScore = readStoredScore(item.score)
    const currentScore = readStoredScore(currentItem?.score)
    const serverScore = readStoredScore(serverItem?.score)

    if (nextScore === 0 && currentScore > 0) {
      return {
        ...item,
        score: currentScore,
        damage_notes: currentItem?.damage_notes ?? item.damage_notes,
      }
    }

    if (nextScore === 0 && serverScore > 0) {
      return {
        ...item,
        score: serverScore,
        damage_notes: serverItem?.damage_notes ?? item.damage_notes,
      }
    }

    return {
      ...item,
      score: nextScore,
    }
  })
}

export async function listInspectionsForCell(input: {
  database: PowerSyncDatabase
  cellId: string
  artisanId: string
  includeOthersSubmitted: boolean
}): Promise<InspectionRow[]> {
  if (input.includeOthersSubmitted) {
    return input.database.getAll(
      `SELECT * FROM inspections WHERE cell_id = ? AND (artisan_id = ? OR status = 'SUBMITTED') ORDER BY inspection_date DESC`,
      [input.cellId, input.artisanId]
    ) as Promise<InspectionRow[]>
  }

  return input.database.getAll(
    `SELECT * FROM inspections WHERE cell_id = ? AND artisan_id = ? ORDER BY inspection_date DESC`,
    [input.cellId, input.artisanId]
  ) as Promise<InspectionRow[]>
}

export async function listInspectionsForArtisan(
  database: PowerSyncDatabase,
  artisanId: string
): Promise<InspectionRow[]> {
  return database.getAll(
    `SELECT * FROM inspections WHERE artisan_id = ? ORDER BY inspection_date DESC`,
    [artisanId]
  ) as Promise<InspectionRow[]>
}

export async function getInspectionById(
  database: PowerSyncDatabase,
  inspectionId: string
): Promise<InspectionRow | null> {
  return database.getOptional(`SELECT * FROM inspections WHERE id = ?`, [
    inspectionId,
  ]) as Promise<InspectionRow | null>
}

export async function getInspectionItems(
  database: PowerSyncDatabase,
  inspectionId: string
): Promise<InspectionItemRow[]> {
  return database.getAll(
    `SELECT * FROM inspection_items WHERE inspection_id = ?`,
    [inspectionId]
  ) as Promise<InspectionItemRow[]>
}

export async function getInspectionPhotos(
  database: PowerSyncDatabase,
  inspectionId: string
): Promise<InspectionPhotoRow[]> {
  return database.getAll(
    `SELECT * FROM inspection_photos WHERE inspection_id = ?`,
    [inspectionId]
  ) as Promise<InspectionPhotoRow[]>
}

/**
 * A PowerSync checkpoint can delete local score rows before the server copy
 * is streamed back. Applying that shorter read hides the sheet.
 * Returns true when the incoming read covers fewer required components than
 * the rows already on screen.
 */
export function incomingSheetDropsComponentCoverage(input: {
  currentComponentIds: readonly string[]
  nextComponentIds: readonly string[]
  requiredComponentIds: readonly string[]
}): boolean {
  if (input.currentComponentIds.length === 0) {
    return false
  }

  const requiredIds =
    input.requiredComponentIds.length > 0
      ? input.requiredComponentIds
      : input.currentComponentIds
  const currentIds = new Set(input.currentComponentIds)
  const nextIds = new Set(input.nextComponentIds)
  let currentHits = 0
  let nextHits = 0

  for (const componentId of requiredIds) {
    if (currentIds.has(componentId)) {
      currentHits += 1
    }
    if (nextIds.has(componentId)) {
      nextHits += 1
    }
  }

  return nextHits < currentHits
}

export async function ensureDraftInspectionItems(
  database: PowerSyncDatabase,
  inspectionId: string,
  components: ComponentTemplateDto[]
): Promise<void> {
  const existingItems = await getInspectionItems(database, inspectionId)
  const componentIdsWithItems = new Set(
    existingItems.map((item) => item.component_id)
  )

  for (const component of components) {
    if (componentIdsWithItems.has(component.id)) {
      continue
    }

    await database.execute(
      `INSERT INTO inspection_items (id, inspection_id, component_id, score, damage_notes) VALUES (?, ?, ?, 0, NULL)`,
      [crypto.randomUUID(), inspectionId, component.id]
    )
  }
}

/**
 * Put back score rows that are on screen (or required by the template) but
 * missing from SQLite. Reuses the on-screen id and score so a sync gap does
 * not reset the tap the user just made.
 */
export async function restoreMissingInspectionItems(
  database: PowerSyncDatabase,
  inspectionId: string,
  components: { id: string }[],
  preservedItems: InspectionItemRow[]
): Promise<void> {
  const existingItems = await getInspectionItems(database, inspectionId)
  const componentIdsWithItems = new Set(
    existingItems.map((item) => item.component_id)
  )
  const existingItemIds = new Set(existingItems.map((item) => item.id))
  const preservedByComponentId = new Map(
    preservedItems.map((item) => [item.component_id, item])
  )

  for (const component of components) {
    if (componentIdsWithItems.has(component.id)) {
      continue
    }

    const preservedItem = preservedByComponentId.get(component.id)
    const itemId =
      preservedItem && !existingItemIds.has(preservedItem.id)
        ? preservedItem.id
        : crypto.randomUUID()

    await database.execute(
      `INSERT INTO inspection_items (id, inspection_id, component_id, score, damage_notes) VALUES (?, ?, ?, ?, ?)`,
      [
        itemId,
        inspectionId,
        component.id,
        preservedItem?.score ?? 0,
        preservedItem?.damage_notes ?? null,
      ]
    )
    componentIdsWithItems.add(component.id)
    existingItemIds.add(itemId)
  }
}

export async function openOrCreateDraft(input: {
  database: PowerSyncDatabase
  cellId: string
  artisanId: string
  organizationId: string
  components: ComponentTemplateDto[]
}): Promise<string> {
  const existing = (await input.database.getOptional(
    `SELECT * FROM inspections WHERE cell_id = ? AND artisan_id = ? AND status = 'DRAFT' ORDER BY updated_at DESC`,
    [input.cellId, input.artisanId]
  )) as InspectionRow | null

  if (existing) {
    await ensureDraftInspectionItems(
      input.database,
      existing.id,
      input.components
    )
    return existing.id
  }

  const inspectionId = crypto.randomUUID()
  const timestamp = nowIso()
  await input.database.execute(
    `INSERT INTO inspections (id, cell_id, artisan_id, inspection_date, status, organization_id, created_at, updated_at) VALUES (?, ?, ?, ?, 'DRAFT', ?, ?, ?)`,
    [
      inspectionId,
      input.cellId,
      input.artisanId,
      timestamp,
      input.organizationId,
      timestamp,
      timestamp,
    ]
  )

  for (const component of input.components) {
    await input.database.execute(
      `INSERT INTO inspection_items (id, inspection_id, component_id, score, damage_notes) VALUES (?, ?, ?, 0, NULL)`,
      [crypto.randomUUID(), inspectionId, component.id]
    )
  }

  return inspectionId
}

/** Write the scores on screen into SQLite before an upload reads the sheet back. */
export async function writeVisibleInspectionScores(
  database: PowerSyncDatabase,
  inspectionId: string,
  items: InspectionItemRow[]
): Promise<void> {
  const existingItems = await getInspectionItems(database, inspectionId)

  for (const item of items) {
    if (item.inspection_id !== inspectionId) {
      continue
    }

    const score = readStoredScore(item.score)
    const localItem = existingItems.find(
      (existingItem) => existingItem.component_id === item.component_id
    )

    if (!localItem) {
      await database.execute(
        `INSERT INTO inspection_items (id, inspection_id, component_id, score, damage_notes) VALUES (?, ?, ?, ?, ?)`,
        [item.id, inspectionId, item.component_id, score, item.damage_notes]
      )
      existingItems.push({ ...item, inspection_id: inspectionId, score })
      continue
    }

    if (
      readStoredScore(localItem.score) === score &&
      (localItem.damage_notes ?? null) === (item.damage_notes ?? null)
    ) {
      continue
    }

    await database.execute(
      `UPDATE inspection_items SET score = ?, damage_notes = ? WHERE id = ?`,
      [score, item.damage_notes, localItem.id]
    )
    localItem.score = score
    localItem.damage_notes = item.damage_notes
  }
}

export async function confirmDraftScoresOnServer(
  inspectionId: string,
  items: InspectionItemRow[]
): Promise<void> {
  const scoredItems = items.filter(
    (item) =>
      item.inspection_id === inspectionId && readStoredScore(item.score) > 0
  )
  if (scoredItems.length === 0) {
    return
  }

  const snapshot = await listMyServerInspections()
  const serverItems = snapshot.items.filter(
    (item) => item.inspection_id === inspectionId
  )
  const missingScore = scoredItems.find((item) => {
    const serverItem = serverItems.find(
      (candidate) => candidate.component_id === item.component_id
    )
    return readStoredScore(serverItem?.score) !== readStoredScore(item.score)
  })

  if (missingScore) {
    throw new Error("Draft scores did not save. Try Save Draft again.")
  }
}

export async function updateItemScore(input: {
  database: PowerSyncDatabase
  itemId: string
  score: number
}): Promise<void> {
  await input.database.execute(
    `UPDATE inspection_items SET score = ? WHERE id = ?`,
    [input.score, input.itemId]
  )
}

export async function updateItemNotes(input: {
  database: PowerSyncDatabase
  itemId: string
  damageNotes: string
}): Promise<void> {
  await input.database.execute(
    `UPDATE inspection_items SET damage_notes = ? WHERE id = ?`,
    [input.damageNotes, input.itemId]
  )
}

export async function upsertPhotoRow(input: {
  database: PowerSyncDatabase
  photoId: string
  inspectionId: string
  componentId: string
  phase?: "BEFORE" | "AFTER"
  storageKey: string
}): Promise<void> {
  const phase = input.phase ?? "BEFORE"
  const existingPhoto = (await input.database.getOptional(
    `SELECT id FROM inspection_photos WHERE id = ?`,
    [input.photoId]
  )) as { id: string } | null

  if (existingPhoto) {
    await input.database.execute(
      `UPDATE inspection_photos SET storage_key = ?, phase = ? WHERE id = ?`,
      [input.storageKey, phase, input.photoId]
    )
    return
  }

  await input.database.execute(
    `INSERT INTO inspection_photos (id, inspection_id, component_id, phase, storage_key, thumbnail_key) VALUES (?, ?, ?, ?, ?, NULL)`,
    [
      input.photoId,
      input.inspectionId,
      input.componentId,
      phase,
      input.storageKey,
    ]
  )
}

export async function deleteInspectionPhoto(
  database: PowerSyncDatabase,
  photoId: string
): Promise<void> {
  await database.execute(`DELETE FROM inspection_photos WHERE id = ?`, [
    photoId,
  ])
}

export async function markInspectionSubmitted(
  database: PowerSyncDatabase,
  inspectionId: string
): Promise<void> {
  await database.execute(
    `UPDATE inspections SET status = 'SUBMITTED', updated_at = ? WHERE id = ?`,
    [nowIso(), inspectionId]
  )
}

/** Undo a local submit when the server upload fails so the sync queue can drain again. */
export async function revertSubmittedInspectionToDraft(
  database: PowerSyncDatabase,
  inspectionId: string
): Promise<void> {
  const inspection = await getInspectionById(database, inspectionId)
  if (!inspection || inspection.status !== "SUBMITTED") {
    return
  }

  await database.execute(
    `UPDATE inspections SET status = 'DRAFT', updated_at = ? WHERE id = ?`,
    [nowIso(), inspectionId]
  )
}

export async function requeueInspectionForUpload(
  database: PowerSyncDatabase,
  inspectionId: string
): Promise<void> {
  const inspection = (await database.getOptional(
    `SELECT id FROM inspections WHERE id = ?`,
    [inspectionId]
  )) as { id: string } | null

  if (!inspection) {
    throw new Error("Inspection draft not found locally")
  }

  await database.execute(`UPDATE inspections SET updated_at = ? WHERE id = ?`, [
    nowIso(),
    inspectionId,
  ])
}

export async function countPendingCrud(
  database: PowerSyncDatabase
): Promise<number> {
  const row = (await database.getOptional(
    `SELECT COUNT(*) as pending_count FROM ps_crud`
  )) as { pending_count?: number } | null
  return Number(row?.pending_count ?? 0)
}

type PendingCrudData = {
  type?: string
  id?: string
  data?: Record<string, unknown>
}

/**
 * Count upload-queue rows for one inspection. A global count keeps this draft
 * looking unsaved when an older inspection is stuck in the queue.
 */
export async function countPendingCrudForInspection(
  database: PowerSyncDatabase,
  inspectionId: string
): Promise<number> {
  const rawRows = (await database.getAll(`SELECT data FROM ps_crud`)) as {
    data?: string
  }[]
  let pendingCount = 0

  for (const rawRow of rawRows) {
    if (typeof rawRow.data !== "string") {
      continue
    }

    let payload: PendingCrudData
    try {
      payload = JSON.parse(rawRow.data) as PendingCrudData
    } catch {
      continue
    }

    if (payload.type === "inspections" && payload.id === inspectionId) {
      pendingCount += 1
      continue
    }

    const inspectionIdFromData = payload.data?.inspection_id
    if (inspectionIdFromData === inspectionId) {
      pendingCount += 1
      continue
    }

    if (!payload.id) {
      continue
    }

    if (payload.type === "inspection_items") {
      const itemRow = (await database.getOptional(
        `SELECT inspection_id FROM inspection_items WHERE id = ?`,
        [payload.id]
      )) as { inspection_id?: string } | null
      if (itemRow?.inspection_id === inspectionId) {
        pendingCount += 1
      }
      continue
    }

    if (payload.type === "inspection_photos") {
      const photoRow = (await database.getOptional(
        `SELECT inspection_id FROM inspection_photos WHERE id = ?`,
        [payload.id]
      )) as { inspection_id?: string } | null
      if (photoRow?.inspection_id === inspectionId) {
        pendingCount += 1
      }
    }
  }

  return pendingCount
}

export type ServerInspectionSnapshot = {
  inspections: Array<Omit<InspectionRow, "organization_id">>
  items: InspectionItemRow[]
}

export async function listMyServerInspections(): Promise<ServerInspectionSnapshot> {
  return apiRequest<ServerInspectionSnapshot>("/api/inspections/mine", {
    cache: "no-store",
  })
}

/** Copy a server draft into the local database when PowerSync has not streamed it back. */
export async function ensureLocalInspectionFromServer(
  database: PowerSyncDatabase,
  inspection: InspectionRow,
  items: InspectionItemRow[]
): Promise<void> {
  const existingInspection = await getInspectionById(database, inspection.id)
  if (!existingInspection) {
    await database.execute(
      `INSERT INTO inspections (id, cell_id, artisan_id, inspection_date, status, organization_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        inspection.id,
        inspection.cell_id,
        inspection.artisan_id,
        inspection.inspection_date,
        inspection.status,
        inspection.organization_id,
        inspection.created_at,
        inspection.updated_at,
      ]
    )
  }

  const existingItems = await getInspectionItems(database, inspection.id)
  const componentIdsWithItems = new Set(
    existingItems.map((item) => item.component_id)
  )

  for (const item of items) {
    if (item.inspection_id !== inspection.id) {
      continue
    }

    const localItem = existingItems.find(
      (existingItem) => existingItem.component_id === item.component_id
    )
    // A checkpoint can leave the local score at 0 after the server already stored it.
    if (
      localItem &&
      readStoredScore(localItem.score) === 0 &&
      readStoredScore(item.score) !== 0
    ) {
      await database.execute(
        `UPDATE inspection_items SET score = ?, damage_notes = ? WHERE id = ?`,
        [item.score, item.damage_notes, localItem.id]
      )
      continue
    }

    if (componentIdsWithItems.has(item.component_id)) {
      continue
    }

    await database.execute(
      `INSERT INTO inspection_items (id, inspection_id, component_id, score, damage_notes) VALUES (?, ?, ?, ?, ?)`,
      [
        item.id,
        item.inspection_id,
        item.component_id,
        item.score,
        item.damage_notes,
      ]
    )
    componentIdsWithItems.add(item.component_id)
  }
}

export class DiscardDraftInspectionError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "DiscardDraftInspectionError"
  }
}

type PendingCrudPayload = {
  type?: string
  id?: string
  data?: Record<string, unknown>
}

export function parseInspectionIdFromUploadError(
  errorMessage: string
): string | null {
  for (const segment of errorMessage.split(";")) {
    const match = segment.trim().match(/^inspections:([^:]+):/)
    if (match?.[1]) {
      return match[1]
    }
  }

  return null
}

export function isPrematureSubmitUploadError(errorMessage: string): boolean {
  return (
    errorMessage.includes("Select a score for every component") ||
    errorMessage.includes("Inspection is not ready to submit")
  )
}

/**
 * Drop a stuck SUBMITTED upload and return the inspection to draft locally so
 * scores can be completed and the queue can drain again.
 */
export async function recoverPrematureSubmitUpload(
  database: PowerSyncDatabase,
  inspectionId: string
): Promise<boolean> {
  const inspection = await getInspectionById(database, inspectionId)
  if (!inspection || inspection.status !== "SUBMITTED") {
    return false
  }

  const [items, photos] = await Promise.all([
    getInspectionItems(database, inspectionId),
    getInspectionPhotos(database, inspectionId),
  ])

  await revertSubmittedInspectionToDraft(database, inspectionId)
  await removePendingCrudForInspection(database, inspectionId, [
    ...items.map((item) => item.id),
    ...photos.map((photo) => photo.id),
  ])
  await requeueInspectionForUpload(database, inspectionId)
  return true
}

async function removePendingCrudForInspection(
  database: PowerSyncDatabase,
  inspectionId: string,
  relatedRecordIds: string[]
): Promise<void> {
  const relatedIds = new Set([inspectionId, ...relatedRecordIds])
  const rawRows = (await database.getAll(
    `SELECT id, data FROM ps_crud ORDER BY id ASC`
  )) as { id: string; data: string }[]

  for (const rawRow of rawRows) {
    let payload: PendingCrudPayload
    try {
      payload = JSON.parse(rawRow.data) as PendingCrudPayload
    } catch {
      continue
    }

    const table = payload.type
    if (
      table !== "inspections" &&
      table !== "inspection_items" &&
      table !== "inspection_photos"
    ) {
      continue
    }

    const recordId = payload.id
    const nestedInspectionId = payload.data?.inspection_id
    const matchesRecord =
      typeof recordId === "string" && relatedIds.has(recordId)
    const matchesNestedInspection = nestedInspectionId === inspectionId

    if (matchesRecord || matchesNestedInspection) {
      await database.execute(`DELETE FROM ps_crud WHERE id = ?`, [rawRow.id])
    }
  }
}

async function discardDraftInspectionOnServer(
  inspectionId: string
): Promise<void> {
  await apiRequest<void>(`/api/inspections/drafts/${inspectionId}`, {
    method: "DELETE",
  })
}

export async function discardDraftInspection(input: {
  database: PowerSyncDatabase | null
  inspectionId: string
  artisanId: string
}): Promise<void> {
  const inspection = input.database
    ? await getInspectionById(input.database, input.inspectionId)
    : null

  if (!inspection) {
    await discardDraftInspectionOnServer(input.inspectionId)
    return
  }

  if (inspection.status !== "DRAFT") {
    throw new DiscardDraftInspectionError(
      "Only draft inspections can be discarded"
    )
  }

  if (inspection.artisan_id !== input.artisanId) {
    throw new DiscardDraftInspectionError(
      "You can only discard your own draft inspections"
    )
  }

  const items = await getInspectionItems(input.database!, input.inspectionId)
  const photos = await getInspectionPhotos(input.database!, input.inspectionId)
  const relatedRecordIds = [
    ...items.map((item) => item.id),
    ...photos.map((photo) => photo.id),
  ]

  for (const photo of photos) {
    await deleteLocalPhoto(photo.id)
  }

  await input.database!.execute(
    `DELETE FROM inspection_photos WHERE inspection_id = ?`,
    [input.inspectionId]
  )
  await input.database!.execute(
    `DELETE FROM inspection_items WHERE inspection_id = ?`,
    [input.inspectionId]
  )
  await input.database!.execute(`DELETE FROM inspections WHERE id = ?`, [
    input.inspectionId,
  ])

  await removePendingCrudForInspection(
    input.database!,
    input.inspectionId,
    relatedRecordIds
  )

  try {
    await discardDraftInspectionOnServer(input.inspectionId)
  } catch {
    // Local discard already succeeded; server copy may not exist yet.
  }
}
