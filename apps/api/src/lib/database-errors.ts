function readErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message
  }

  if (error && typeof error === "object" && "message" in error) {
    const message = error.message
    if (typeof message === "string") {
      return message
    }
  }

  return String(error)
}

function readErrorCode(error: unknown): string | undefined {
  if (!error || typeof error !== "object" || !("code" in error)) {
    return undefined
  }

  const code = error.code
  return typeof code === "string" ? code : undefined
}

/** Postgres / pg pool errors that can occur when the DB restarts during deploy. */
export function isTransientDatabaseError(error: unknown): boolean {
  const message = readErrorMessage(error).toLowerCase()
  const code = readErrorCode(error)

  if (code === "ECONNREFUSED" || code === "ECONNRESET" || code === "57P01") {
    return true
  }

  return (
    message.includes("connection terminated unexpectedly") ||
    message.includes("connection terminated") ||
    message.includes("server closed the connection unexpectedly")
  )
}
