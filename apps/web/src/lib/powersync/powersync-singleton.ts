import type { PowerSyncDatabase } from "@powersync/web"

import { resetLocalOfflineData } from "./reset-local-offline-data"
import { clearPowerSyncEndpoint } from "./sync-endpoint.ts"

let sharedDatabase: PowerSyncDatabase | undefined

export function getSharedPowerSyncDatabase(): PowerSyncDatabase | undefined {
  return sharedDatabase
}

export function setSharedPowerSyncDatabase(database: PowerSyncDatabase | undefined): void {
  sharedDatabase = database
}

export async function clearPowerSyncSingleton(): Promise<void> {
  if (!sharedDatabase) {
    return
  }

  try {
    await sharedDatabase.disconnect()
  } catch {
    // Ignore disconnect errors during local reset.
  }

  sharedDatabase = undefined
  clearPowerSyncEndpoint()
}

export async function resetPowerSyncLocalData(): Promise<void> {
  await clearPowerSyncSingleton()
  await resetLocalOfflineData()
}
