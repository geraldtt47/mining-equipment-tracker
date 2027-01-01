import { describe, expect, test } from "vitest"

import { deriveInspectionDraftSyncProgress } from "./inspection-draft-sync-progress"

describe("deriveInspectionDraftSyncProgress", () => {
  test("reports preparing when local sheet is not ready", () => {
    const progress = deriveInspectionDraftSyncProgress({
      localSheetReady: false,
      serverReady: true,
      pendingCrudCount: 0,
      pendingPhotoCount: 0,
      photosUploading: false,
      isOnline: true,
    })

    expect(progress.label).toBe("Preparing score sheet…")
    expect(progress.readyForSubmit).toBe(false)
    expect(progress.completedSteps).toBe(0)
    expect(progress.showProgress).toBe(true)
  })

  test("is ready when all online sync steps complete", () => {
    const progress = deriveInspectionDraftSyncProgress({
      localSheetReady: true,
      serverReady: true,
      pendingCrudCount: 0,
      pendingPhotoCount: 0,
      photosUploading: false,
      isOnline: true,
    })

    expect(progress.readyForSubmit).toBe(true)
    expect(progress.percent).toBe(100)
    expect(progress.label).toBe("Ready to submit")
    expect(progress.showProgress).toBe(false)
  })

  test("allows offline submit when local sheet and photos are idle", () => {
    const progress = deriveInspectionDraftSyncProgress({
      localSheetReady: true,
      serverReady: false,
      pendingCrudCount: 3,
      pendingPhotoCount: 0,
      photosUploading: false,
      isOnline: false,
    })

    expect(progress.readyForSubmit).toBe(true)
    expect(progress.serverReady).toBe(true)
  })
})
