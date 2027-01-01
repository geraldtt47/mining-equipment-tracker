const PHOTO_DB = "conmon-photos"
const PHOTO_STORE = "blobs"

const memoryPhotoStore = new Map<string, Blob>()
let indexedDbUnavailable = false

function openPhotoDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("IndexedDB is not available"))
  }

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(PHOTO_DB, 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore(PHOTO_STORE)
    }
    request.onsuccess = () => {
      resolve(request.result)
    }
    request.onerror = () => {
      reject(request.error ?? new Error("IndexedDB open failed"))
    }
  })
}

export async function putLocalPhoto(photoId: string, blob: Blob): Promise<void> {
  if (indexedDbUnavailable) {
    memoryPhotoStore.set(photoId, blob)
    return
  }

  try {
    const database = await openPhotoDb()
    await new Promise<void>((resolve, reject) => {
      const tx = database.transaction(PHOTO_STORE, "readwrite")
      tx.objectStore(PHOTO_STORE).put(blob, photoId)
      tx.oncomplete = () => {
        resolve()
      }
      tx.onerror = () => {
        reject(tx.error ?? new Error("IndexedDB write failed"))
      }
    })
  } catch {
    indexedDbUnavailable = true
    memoryPhotoStore.set(photoId, blob)
  }
}

export async function getLocalPhoto(photoId: string): Promise<Blob | undefined> {
  const memoryBlob = memoryPhotoStore.get(photoId)
  if (memoryBlob) {
    return memoryBlob
  }

  if (indexedDbUnavailable) {
    return undefined
  }

  try {
    const database = await openPhotoDb()
    return await new Promise((resolve, reject) => {
      const tx = database.transaction(PHOTO_STORE, "readonly")
      const request = tx.objectStore(PHOTO_STORE).get(photoId)
      request.onsuccess = () => {
        resolve(request.result as Blob | undefined)
      }
      request.onerror = () => {
        reject(request.error ?? new Error("IndexedDB read failed"))
      }
    })
  } catch {
    indexedDbUnavailable = true
    return memoryPhotoStore.get(photoId)
  }
}

export async function listLocalPhotoIds(): Promise<string[]> {
  const photoIds = new Set(memoryPhotoStore.keys())

  if (indexedDbUnavailable) {
    return [...photoIds]
  }

  try {
    const database = await openPhotoDb()
    const storedIds = await new Promise<string[]>((resolve, reject) => {
      const tx = database.transaction(PHOTO_STORE, "readonly")
      const request = tx.objectStore(PHOTO_STORE).getAllKeys()
      request.onsuccess = () => {
        resolve((request.result as IDBValidKey[]).map((key) => String(key)))
      }
      request.onerror = () => {
        reject(request.error ?? new Error("IndexedDB key read failed"))
      }
    })

    for (const photoId of storedIds) {
      photoIds.add(photoId)
    }
  } catch {
    indexedDbUnavailable = true
  }

  return [...photoIds]
}

export async function deleteLocalPhoto(photoId: string): Promise<void> {
  memoryPhotoStore.delete(photoId)

  if (indexedDbUnavailable) {
    return
  }

  try {
    const database = await openPhotoDb()
    await new Promise<void>((resolve, reject) => {
      const tx = database.transaction(PHOTO_STORE, "readwrite")
      tx.objectStore(PHOTO_STORE).delete(photoId)
      tx.oncomplete = () => {
        resolve()
      }
      tx.onerror = () => {
        reject(tx.error ?? new Error("IndexedDB delete failed"))
      }
    })
  } catch {
    indexedDbUnavailable = true
  }
}

/** Test helper — reset in-memory fallback state. */
export function resetPhotoStoreForTests(): void {
  memoryPhotoStore.clear()
  indexedDbUnavailable = false
}
