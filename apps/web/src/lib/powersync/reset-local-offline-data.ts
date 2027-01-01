const PHOTO_DB_NAME = "conmon-photos"
const POWER_SYNC_DB_FILENAME = "conmon-powersync-v2.db"

function deleteIndexedDb(databaseName: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase(databaseName)
    request.onsuccess = () => {
      resolve()
    }
    request.onerror = () => {
      reject(request.error ?? new Error(`Failed to delete IndexedDB database ${databaseName}`))
    }
    request.onblocked = () => {
      reject(
        new Error(
          `IndexedDB delete blocked for ${databaseName}. Close other tabs using this app and try again.`
        )
      )
    }
  })
}

async function deleteMatchingIndexedDatabases(): Promise<void> {
  if (typeof indexedDB === "undefined") {
    return
  }

  const knownNames = new Set([PHOTO_DB_NAME, POWER_SYNC_DB_FILENAME])

  if ("databases" in indexedDB && typeof indexedDB.databases === "function") {
    const databases = await indexedDB.databases()
    for (const database of databases) {
      const databaseName = database.name
      if (!databaseName) {
        continue
      }

      const isConmonDatabase =
        databaseName.includes("conmon") ||
        databaseName.includes("powersync") ||
        databaseName === POWER_SYNC_DB_FILENAME

      if (isConmonDatabase) {
        knownNames.add(databaseName)
      }
    }
  }

  for (const databaseName of knownNames) {
    try {
      await deleteIndexedDb(databaseName)
    } catch (error) {
      console.warn(`Could not delete IndexedDB database ${databaseName}`, error)
    }
  }
}

export async function resetLocalOfflineData(): Promise<void> {
  await deleteMatchingIndexedDatabases()
  window.location.reload()
}
