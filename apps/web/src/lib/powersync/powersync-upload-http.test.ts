import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import {
  clearPowerSyncUploadRateLimitForTests,
  isPowerSyncUploadRateLimited,
  postPowerSyncCrud,
  registerPowerSyncUploadRateLimit,
} from "./powersync-upload-http"

describe("powersync-upload-http", () => {
  const originalFetch = globalThis.fetch

  beforeEach(() => {
    clearPowerSyncUploadRateLimitForTests()
  })

  afterEach(() => {
    clearPowerSyncUploadRateLimitForTests()
    globalThis.fetch = originalFetch
  })

  test("registers client-side pause when upload returns 429", async () => {
    globalThis.fetch = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          error: "TooManyRequests",
          message: "Too many PowerSync upload requests. Please retry later.",
        }),
        {
          status: 429,
          headers: {
            "content-type": "application/json",
            "retry-after": "3",
          },
        }
      )
    }) as typeof fetch

    await expect(
      postPowerSyncCrud([
        {
          op: "PUT",
          type: "inspections",
          id: "insp-1",
          opData: {},
        },
      ])
    ).rejects.toThrow(/rate limited/i)

    expect(isPowerSyncUploadRateLimited()).toBe(true)
  })

  test("skips upload while pause is active", async () => {
    registerPowerSyncUploadRateLimit(60)
    const fetchMock = vi.fn() as typeof fetch
    globalThis.fetch = fetchMock

    await expect(
      postPowerSyncCrud([
        {
          op: "PUT",
          type: "inspections",
          id: "insp-1",
          opData: {},
        },
      ])
    ).rejects.toThrow(/rate limited/i)

    expect(fetchMock).not.toHaveBeenCalled()
  })
})
