/** Shared API error JSON shape for Express handlers (Phase 2+). */
export type ApiErrorResponse = {
  error: string
  message?: string
}
