import type { InspectionCrudOperation } from "./inspection-crud-batch"

export type PowerSyncUploadResponse = {
  applied: number
  errors?: string[]
}

export class PowerSyncUploadRateLimitedError extends Error {
  readonly retryAfterMs: number

  constructor(retryAfterMs: number) {
    super(
      `PowerSync upload rate limited. Retry in ${Math.ceil(retryAfterMs / 1000)}s.`
    )
    this.name = "PowerSyncUploadRateLimitedError"
    this.retryAfterMs = retryAfterMs
  }
}

let uploadPausedUntilMs = 0

export function getPowerSyncUploadPausedUntilMs(): number {
  return uploadPausedUntilMs
}

export function isPowerSyncUploadRateLimited(): boolean {
  return Date.now() < uploadPausedUntilMs
}

export function clearPowerSyncUploadRateLimitForTests(): void {
  uploadPausedUntilMs = 0
}

export function registerPowerSyncUploadRateLimit(
  retryAfterSeconds: number | null
): void {
  const fallbackMs = 5_000
  const retryMs =
    retryAfterSeconds != null && Number.isFinite(retryAfterSeconds)
      ? Math.max(0, retryAfterSeconds) * 1000
      : fallbackMs
  const nextPauseUntil = Date.now() + Math.max(retryMs, 1_000)
  uploadPausedUntilMs = Math.max(uploadPausedUntilMs, nextPauseUntil)
}

function parseRetryAfterSeconds(response: Response): number | null {
  const header = response.headers.get("retry-after")
  if (!header) {
    return null
  }

  const seconds = Number(header)
  if (Number.isFinite(seconds) && seconds >= 0) {
    return seconds
  }

  return null
}

export function isPowerSyncUploadRateLimitError(
  error: unknown
): error is PowerSyncUploadRateLimitedError {
  return error instanceof PowerSyncUploadRateLimitedError
}

export async function postPowerSyncCrud(
  crud: InspectionCrudOperation[]
): Promise<PowerSyncUploadResponse> {
  if (crud.length === 0) {
    throw new Error("PowerSync upload failed")
  }

  if (isPowerSyncUploadRateLimited()) {
    throw new PowerSyncUploadRateLimitedError(
      Math.max(0, uploadPausedUntilMs - Date.now())
    )
  }

  let response: Response
  try {
    response = await fetch("/api/powersync/upload", {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ crud }),
    })
  } catch {
    throw new Error("PowerSync upload failed")
  }

  const payload = (await response.json()) as PowerSyncUploadResponse & {
    message?: string
    error?: string
  }

  if (response.status === 429) {
    registerPowerSyncUploadRateLimit(parseRetryAfterSeconds(response))
    throw new PowerSyncUploadRateLimitedError(
      Math.max(0, uploadPausedUntilMs - Date.now())
    )
  }

  const uploadErrors =
    payload.errors && payload.errors.length > 0
      ? payload.errors.join("; ")
      : null

  if (!response.ok || uploadErrors) {
    throw new Error(
      uploadErrors ?? payload.message ?? "PowerSync upload failed"
    )
  }

  if (payload.applied < 1) {
    throw new Error("PowerSync upload failed")
  }

  return payload
}

export async function sleepUntilPowerSyncUploadAllowed(): Promise<void> {
  const waitMs = uploadPausedUntilMs - Date.now()
  if (waitMs <= 0) {
    return
  }

  await new Promise<void>((resolve) => {
    window.setTimeout(resolve, waitMs)
  })
}
