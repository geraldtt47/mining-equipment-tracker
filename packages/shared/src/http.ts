/* oxlint-disable complexity -- shared HTTP client handles auth, JSON, and error mapping */
import { getHeadlessConfig } from "./headless-config"

export class HeadlessApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = "HeadlessApiError"
    this.status = status
    this.code = code
  }
}

export async function apiRequest<ResponseBody>(
  path: string,
  options: {
    method?: string
    body?: unknown
    searchParams?: Record<string, string | undefined>
    cache?: RequestCache
  } = {}
): Promise<ResponseBody> {
  const baseUrl = getHeadlessConfig().http.baseUrl.replace(/\/$/, "")
  const searchParams = new URLSearchParams()

  if (options.searchParams) {
    for (const [key, value] of Object.entries(options.searchParams)) {
      if (value) {
        searchParams.set(key, value)
      }
    }
  }

  const queryString = searchParams.toString()
  const requestUrl = `${baseUrl}${path}${queryString ? `?${queryString}` : ""}`
  const response = await fetch(requestUrl, {
    method: options.method ?? "GET",
    credentials: "include",
    cache: options.cache,
    headers: options.body ? { "content-type": "application/json" } : undefined,
    body: options.body ? JSON.stringify(options.body) : undefined,
  })

  if (response.status === 204) {
    return undefined as ResponseBody
  }

  if (response.status === 304) {
    throw new HeadlessApiError(304, "NotModified", "Response not modified")
  }

  const payload = (await response.json()) as {
    error?: string
    message?: string
  } & ResponseBody

  if (!response.ok) {
    throw new HeadlessApiError(
      response.status,
      payload.error ?? "Error",
      payload.message ?? "Request failed"
    )
  }

  return payload
}
