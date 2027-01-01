import type { PowerSyncDatabase } from "@powersync/web"

import { ConmonBackendConnector } from "./connector"
import { countPendingCrud } from "./inspection-repo"
import {
  isPowerSyncUploadRateLimitError,
  isPowerSyncUploadRateLimited,
} from "./powersync-upload-http"

const MAX_DRAIN_ROUNDS = 50

export async function drainPendingCrud(
  database: PowerSyncDatabase,
  connector: ConmonBackendConnector = new ConmonBackendConnector()
): Promise<{ remainingCount: number }> {
  if (isPowerSyncUploadRateLimited()) {
    return { remainingCount: await countPendingCrud(database) }
  }

  let previousPendingCount = Number.POSITIVE_INFINITY

  for (let round = 0; round < MAX_DRAIN_ROUNDS; round += 1) {
    const pendingCount = await countPendingCrud(database)
    if (pendingCount === 0) {
      return { remainingCount: 0 }
    }

    if (isPowerSyncUploadRateLimited()) {
      return { remainingCount: pendingCount }
    }

    try {
      await connector.uploadData(database)
    } catch (error) {
      if (isPowerSyncUploadRateLimitError(error)) {
        return { remainingCount: await countPendingCrud(database) }
      }

      throw error
    }

    const nextPendingCount = await countPendingCrud(database)
    if (nextPendingCount === 0) {
      return { remainingCount: 0 }
    }

    if (
      nextPendingCount >= pendingCount &&
      nextPendingCount >= previousPendingCount
    ) {
      break
    }

    previousPendingCount = nextPendingCount
  }

  return { remainingCount: await countPendingCrud(database) }
}

export async function flushPendingCrudQueue(
  database: PowerSyncDatabase
): Promise<{ remainingCount: number }> {
  return drainPendingCrud(database)
}
