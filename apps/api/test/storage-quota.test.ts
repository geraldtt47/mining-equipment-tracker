import { afterEach, describe, expect, spyOn, test } from "bun:test"

import * as minio from "../src/lib/minio"
import {
  getConfiguredStorageQuotaBytes,
  getStorageQuotaStatus,
  refreshStorageQuotaStatus,
} from "../src/lib/storage-quota"

describe("storage quota", () => {
  const originalQuotaBytes = process.env.MINIO_STORAGE_QUOTA_BYTES
  const originalWarningThreshold = process.env.MINIO_STORAGE_WARNING_THRESHOLD

  afterEach(() => {
    if (originalQuotaBytes === undefined) {
      delete process.env.MINIO_STORAGE_QUOTA_BYTES
    } else {
      process.env.MINIO_STORAGE_QUOTA_BYTES = originalQuotaBytes
    }

    if (originalWarningThreshold === undefined) {
      delete process.env.MINIO_STORAGE_WARNING_THRESHOLD
    } else {
      process.env.MINIO_STORAGE_WARNING_THRESHOLD = originalWarningThreshold
    }

    const usageSpy = minio.getBucketUsageBytes as { mockRestore?: () => void }
    usageSpy.mockRestore?.()
  })

  test("flags warning when usage crosses threshold", async () => {
    process.env.MINIO_STORAGE_QUOTA_BYTES = "1000"
    process.env.MINIO_STORAGE_WARNING_THRESHOLD = "0.8"
    spyOn(minio, "getBucketUsageBytes").mockResolvedValue(850)

    const status = await getStorageQuotaStatus()

    expect(status.usedBytes).toBe(850)
    expect(status.quotaBytes).toBe(1000)
    expect(status.usagePercent).toBe(85)
    expect(status.warningThresholdPercent).toBe(80)
    expect(status.isWarning).toBe(true)
    expect(status.isExceeded).toBe(false)
  })

  test("flags exceeded when usage reaches quota", async () => {
    process.env.MINIO_STORAGE_QUOTA_BYTES = "1000"
    spyOn(minio, "getBucketUsageBytes").mockResolvedValue(1200)

    const status = await getStorageQuotaStatus()

    expect(status.isWarning).toBe(true)
    expect(status.isExceeded).toBe(true)
  })

  test("refreshStorageQuotaStatus returns null when MinIO check fails", async () => {
    spyOn(minio, "getBucketUsageBytes").mockRejectedValue(new Error("MinIO unavailable"))

    const status = await refreshStorageQuotaStatus({ force: true })

    expect(status).toBeNull()
  })

  test("uses default quota when env is unset", () => {
    delete process.env.MINIO_STORAGE_QUOTA_BYTES

    expect(getConfiguredStorageQuotaBytes()).toBe(50 * 1024 * 1024 * 1024)
  })
})
