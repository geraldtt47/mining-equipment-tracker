import type { PowerSyncDatabase } from "@powersync/web"

import { ConmonBackendConnector } from "./connector"
import {
  buildInspectionDraftCrudBatch,
  buildInspectionHeaderCrud,
  type InspectionCrudOperation,
} from "./inspection-crud-batch"
import { splitCrudByArtisanOwnership } from "./inspection-crud-ownership"
import {
  countPendingCrud,
  getInspectionById,
  requeueInspectionForUpload,
} from "./inspection-repo"
import { runWithInspectionSyncLock } from "./inspection-sync-lock"
import { drainPendingCrud } from "./sync-drain"
import { resolvePowerSyncUploadActor } from "./upload-actor"
import { HeadlessApiError, apiRequest } from "@repo/shared/http"
import {
  isPowerSyncUploadRateLimitError,
  isPowerSyncUploadRateLimited,
  postPowerSyncCrud,
  sleepUntilPowerSyncUploadAllowed,
} from "./powersync-upload-http"

const MAX_UPLOAD_ATTEMPTS = 4
const BASE_DELAY_MS = 200

async function sleep(milliseconds: number): Promise<void> {
  await new Promise((resolve) => {
    globalThis.setTimeout(resolve, milliseconds)
  })
}

async function pushPowerSyncCrudBatch(
  crud: InspectionCrudOperation[]
): Promise<void> {
  if (crud.length === 0) {
    throw new Error("PowerSync upload failed")
  }

  const artisanId = await resolvePowerSyncUploadActor()
  if (!artisanId) {
    throw new Error("Inspection upload requires a signed-in artisan session")
  }

  await postPowerSyncCrud(crud)
}

async function pushInspectionHeaderBatch(
  database: PowerSyncDatabase,
  inspectionId: string
): Promise<void> {
  const headerOperation = await buildInspectionHeaderCrud(
    database,
    inspectionId
  )
  if (!headerOperation) {
    throw new Error("Inspection draft not found locally")
  }

  const artisanId = await resolvePowerSyncUploadActor()
  if (!artisanId) {
    throw new Error("Inspection upload requires a signed-in artisan session")
  }

  const inspection = await getInspectionById(database, inspectionId)
  if (!inspection || inspection.artisan_id !== artisanId) {
    throw new Error("Inspection not owned by the signed-in artisan")
  }

  await pushPowerSyncCrudBatch([headerOperation])
}

async function pushInspectionDraftBatch(
  database: PowerSyncDatabase,
  inspectionId: string
): Promise<void> {
  const crud = await buildInspectionDraftCrudBatch(database, inspectionId)
  const artisanId = await resolvePowerSyncUploadActor()
  if (!artisanId) {
    throw new Error("Inspection upload requires a signed-in artisan session")
  }

  const { owned, foreign } = await splitCrudByArtisanOwnership(
    database,
    crud,
    artisanId
  )
  if (foreign.length > 0 || owned.length === 0) {
    throw new Error("Inspection not owned by the signed-in artisan")
  }

  await pushPowerSyncCrudBatch(owned)
}

const lastKnownDraftReadyById = new Map<string, boolean>()

export function getCachedInspectionDraftReadyOnServer(
  inspectionId: string
): boolean | null {
  if (!lastKnownDraftReadyById.has(inspectionId)) {
    return null
  }

  return lastKnownDraftReadyById.get(inspectionId) ?? false
}

export function clearCachedInspectionDraftReadyOnServer(
  inspectionId: string
): void {
  lastKnownDraftReadyById.delete(inspectionId)
}

export async function isInspectionDraftReadyOnServer(
  inspectionId: string
): Promise<boolean> {
  try {
    const payload = await apiRequest<{ ready: boolean }>(
      `/api/inspections/drafts/${inspectionId}/ready`,
      { cache: "no-store" }
    )
    const ready = payload.ready === true
    lastKnownDraftReadyById.set(inspectionId, ready)
    return ready
  } catch (error) {
    if (error instanceof HeadlessApiError && error.status === 304) {
      return lastKnownDraftReadyById.get(inspectionId) ?? false
    }

    return false
  }
}

async function isDraftReadyOnServer(inspectionId: string): Promise<boolean> {
  return isInspectionDraftReadyOnServer(inspectionId)
}

async function drainPendingCrudBestEffort(
  database: PowerSyncDatabase,
  connector: ConmonBackendConnector
): Promise<void> {
  if (isPowerSyncUploadRateLimited()) {
    return
  }

  try {
    await drainPendingCrud(database, connector)
  } catch (error) {
    if (isPowerSyncUploadRateLimitError(error)) {
      return
    }

    console.warn("Best-effort PowerSync drain failed", error)
  }
}

async function waitForDraftReadyOnServer(
  database: PowerSyncDatabase,
  inspectionId: string,
  pushDraftBatch: (
    database: PowerSyncDatabase,
    inspectionId: string
  ) => Promise<void>
): Promise<void> {
  const connector = new ConmonBackendConnector()

  // A ready header with an empty queue used to return before this push. The
  // scores on screen never entered the upload, so Continue opened a blank draft.
  await pushDraftBatch(database, inspectionId)
  await drainPendingCrudBestEffort(database, connector)
  if (
    (await countPendingCrud(database)) === 0 &&
    (await isDraftReadyOnServer(inspectionId))
  ) {
    return
  }

  if (await isDraftReadyOnServer(inspectionId)) {
    await drainPendingCrudBestEffort(database, connector)
    if ((await countPendingCrud(database)) === 0) {
      return
    }

    // The draft header is already on the server, so a score tap only queues a
    // row patch. If that queue does not drain, send the local sheet anyway.
    // Otherwise the score stays on this device and the progress bar sits at 3/4.
    await pushDraftBatch(database, inspectionId)
    await drainPendingCrudBestEffort(database, connector)
    if ((await countPendingCrud(database)) === 0) {
      return
    }
  }

  for (let attempt = 0; attempt < MAX_UPLOAD_ATTEMPTS; attempt += 1) {
    if (isPowerSyncUploadRateLimited()) {
      await sleepUntilPowerSyncUploadAllowed()
    }

    const localInspection = await getInspectionById(database, inspectionId)
    if (!localInspection) {
      throw new Error("Inspection draft not found locally")
    }

    const pendingCrudCount = await countPendingCrud(database)
    if (pendingCrudCount > 0) {
      await drainPendingCrudBestEffort(database, connector)
    }

    const queueStillPending = (await countPendingCrud(database)) > 0
    const headerReady = await isDraftReadyOnServer(inspectionId)
    // The draft header existing is not the same as the score being stored.
    // A queued score patch can fail forever (its local item id is not on the
    // server). Drain then reports the header as ready and the score never leaves
    // this device. Send the local sheet whenever that queue is still sitting here.
    if (queueStillPending || !headerReady) {
      await pushDraftBatch(database, inspectionId)
      await drainPendingCrudBestEffort(database, connector)
    }

    if (await isDraftReadyOnServer(inspectionId)) {
      return
    }

    if ((await countPendingCrud(database)) === 0) {
      await requeueInspectionForUpload(database, inspectionId)
      await drainPendingCrudBestEffort(database, connector)
    }

    if (await isDraftReadyOnServer(inspectionId)) {
      return
    }

    if (attempt < MAX_UPLOAD_ATTEMPTS - 1) {
      if (isPowerSyncUploadRateLimited()) {
        await sleepUntilPowerSyncUploadAllowed()
      } else {
        await sleep(BASE_DELAY_MS * (attempt + 1))
      }
    }
  }

  throw new Error(
    "Inspection is still syncing to the server. Save draft, wait a moment, and try again."
  )
}

/** Ensure the draft inspection header exists on Postgres before photo presign. */
export async function ensureInspectionUploadedForPresign(
  database: PowerSyncDatabase,
  inspectionId: string
): Promise<void> {
  return runWithInspectionSyncLock(inspectionId, async () => {
    if (await isDraftReadyOnServer(inspectionId)) {
      return
    }

    const connector = new ConmonBackendConnector()

    await pushInspectionHeaderBatch(database, inspectionId)

    if (await isDraftReadyOnServer(inspectionId)) {
      return
    }

    await drainPendingCrudBestEffort(database, connector)

    if (!(await isDraftReadyOnServer(inspectionId))) {
      throw new Error(
        "Inspection is still syncing to the server. Save draft, wait a moment, and try again."
      )
    }
  })
}

/** Sync a local draft inspection (header + items + photos) to Postgres. */
export async function syncInspectionDraftToServer(
  database: PowerSyncDatabase,
  inspectionId: string
): Promise<void> {
  return runWithInspectionSyncLock(inspectionId, async () => {
    await waitForDraftReadyOnServer(
      database,
      inspectionId,
      pushInspectionDraftBatch
    )
  })
}
