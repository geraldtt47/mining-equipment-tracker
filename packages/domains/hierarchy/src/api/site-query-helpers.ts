import { HeadlessApiError } from "@repo/shared/http"

export function isSiteNotFoundError(error: unknown): boolean {
  return error instanceof HeadlessApiError && error.status === 404
}

/** Same 404 semantics for site, cell, and other hierarchy GETs. */
export const isApiNotFoundError = isSiteNotFoundError

export const siteHierarchyQueryOptions = {
  retry: (failureCount: number, error: unknown) => {
    if (isSiteNotFoundError(error)) {
      return false
    }

    return failureCount < 2
  },
  refetchOnWindowFocus: (query: { state: { error: unknown } }) => {
    if (isSiteNotFoundError(query.state.error)) {
      return false
    }

    return true
  },
} as const
