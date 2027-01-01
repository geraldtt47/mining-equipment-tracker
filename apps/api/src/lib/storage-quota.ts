import { getBucketUsageBytes, formatMinioConnectionHelp } from "./minio"

const DEFAULT_QUOTA_BYTES = 50 * 1024 * 1024 * 1024
const STORAGE_STATUS_CACHE_MS = 5 * 60 * 1000
const WARNING_LOG_COOLDOWN_MS = 60 * 60 * 1000

export type StorageQuotaStatus = {
  usedBytes: number
  quotaBytes: number
  usagePercent: number
  warningThresholdPercent: number
  isWarning: boolean
  isExceeded: boolean
  checkedAt: string
}

let cachedStorageStatus: StorageQuotaStatus | null = null
let cachedStorageStatusAt = 0
let lastLoggedWarningAt: number | null = null

function parsePositiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback
  }

  return Math.floor(parsed)
}

function parseWarningThresholdPercent(): number {
  const parsed = Number(process.env.MINIO_STORAGE_WARNING_THRESHOLD ?? "0.85")
  if (!Number.isFinite(parsed)) {
    return 85
  }

  return Math.min(100, Math.max(0, parsed * 100))
}

export function getConfiguredStorageQuotaBytes(): number {
  return parsePositiveInt(process.env.MINIO_STORAGE_QUOTA_BYTES, DEFAULT_QUOTA_BYTES)
}

export async function getStorageQuotaStatus(): Promise<StorageQuotaStatus> {
  const quotaBytes = getConfiguredStorageQuotaBytes()
  const warningThresholdPercent = parseWarningThresholdPercent()
  const usedBytes = await getBucketUsageBytes()
  const usagePercent = quotaBytes > 0 ? (usedBytes / quotaBytes) * 100 : 0

  return {
    usedBytes,
    quotaBytes,
    usagePercent,
    warningThresholdPercent,
    isWarning: usagePercent >= warningThresholdPercent,
    isExceeded: usedBytes >= quotaBytes,
    checkedAt: new Date().toISOString(),
  }
}

export async function refreshStorageQuotaStatus(options: {
  force?: boolean
} = {}): Promise<StorageQuotaStatus | null> {
  const now = Date.now()
  if (
    !options.force &&
    cachedStorageStatus &&
    now - cachedStorageStatusAt < STORAGE_STATUS_CACHE_MS
  ) {
    return cachedStorageStatus
  }

  try {
    const status = await getStorageQuotaStatus()
    cachedStorageStatus = status
    cachedStorageStatusAt = now

    if (status.isWarning) {
      const shouldLog =
        !lastLoggedWarningAt || now - lastLoggedWarningAt > WARNING_LOG_COOLDOWN_MS

      if (shouldLog) {
        console.warn(
          `[storage-quota] MinIO bucket at ${status.usagePercent.toFixed(1)}% ` +
            `(${status.usedBytes} / ${status.quotaBytes} bytes). ` +
            `Warning threshold: ${status.warningThresholdPercent.toFixed(0)}%.`
        )
        lastLoggedWarningAt = now
      }
    }

    return status
  } catch (error) {
    console.error("[storage-quota] Failed to check MinIO bucket usage")
    console.error(formatMinioConnectionHelp(error))
    return null
  }
}

export function getCachedStorageQuotaStatus(): StorageQuotaStatus | null {
  return cachedStorageStatus
}
