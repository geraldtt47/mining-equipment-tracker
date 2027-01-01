import { describe, expect, test } from "vitest"

import { getPhotoSaveErrorMessage } from "./photo-errors"
import { HeadlessApiError } from "@repo/shared/http"

describe("getPhotoSaveErrorMessage", () => {
  test("maps inspection presign failures to sync guidance", () => {
    const message = getPhotoSaveErrorMessage(
      new HeadlessApiError(403, "FORBIDDEN", "Inspection not owned")
    )

    expect(message).toContain("has not synced yet")
  })

  test("maps MinIO upload failures to storage guidance", () => {
    const message = getPhotoSaveErrorMessage(new Error("MinIO upload failed"))

    expect(message).toContain("MinIO")
    expect(message).toContain("CORS")
  })

  test("maps network failures to storage reachability guidance", () => {
    const message = getPhotoSaveErrorMessage(new TypeError("Failed to fetch"))

    expect(message).toContain("Could not reach photo storage")
  })
})
