import { afterEach, describe, expect, test } from "vitest"

import {
  deleteLocalPhoto,
  getLocalPhoto,
  putLocalPhoto,
  resetPhotoStoreForTests,
} from "./photo-store.ts"

afterEach(() => {
  resetPhotoStoreForTests()
})

describe("photo-store memory fallback", () => {
  test("stores and retrieves photos in memory when indexedDB is unavailable", async () => {
    const originalIndexedDb = globalThis.indexedDB
    Object.defineProperty(globalThis, "indexedDB", {
      configurable: true,
      value: undefined,
    })

    const blob = new Blob(["photo"], { type: "image/webp" })
    await putLocalPhoto("photo-1", blob)

    expect(await getLocalPhoto("photo-1")).toEqual(blob)

    await deleteLocalPhoto("photo-1")
    expect(await getLocalPhoto("photo-1")).toBeUndefined()

    Object.defineProperty(globalThis, "indexedDB", {
      configurable: true,
      value: originalIndexedDb,
    })
  })
})
