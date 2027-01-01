import type { Response } from "express"

type ZodLikeError = {
  issues: Array<{ message?: string }>
}

export function sendZodError(response: Response, error: ZodLikeError): void {
  const firstIssue = error.issues[0]
  response.status(400).json({
    error: "ValidationError",
    message: firstIssue?.message ?? "Invalid request",
  })
}

export function sendNotFound(response: Response, message = "Not found"): void {
  response.status(404).json({
    error: "NotFound",
    message,
  })
}

export function sendForbidden(
  response: Response,
  message = "Insufficient role"
): void {
  response.status(403).json({
    error: "Forbidden",
    message,
  })
}

export function sendConflict(response: Response, message: string): void {
  response.status(409).json({
    error: "Conflict",
    message,
  })
}

export function toIsoDate(value: Date): string {
  return value.toISOString()
}
