const MIN_BETTER_AUTH_SECRET_LENGTH = 32

function isProductionNodeEnv(): boolean {
  return process.env.NODE_ENV === "production"
}

function requireNonEmpty(name: string, value: string | undefined): string {
  const trimmed = value?.trim()
  if (!trimmed) {
    throw new Error(`[env] ${name} is required in production`)
  }
  return trimmed
}

/** Fail fast when required production env vars are missing or invalid. */
export function validateProductionEnv(): void {
  if (!isProductionNodeEnv()) {
    return
  }

  requireNonEmpty("DATABASE_URL", process.env.DATABASE_URL)

  const authSecret = requireNonEmpty("BETTER_AUTH_SECRET", process.env.BETTER_AUTH_SECRET)
  if (authSecret.length < MIN_BETTER_AUTH_SECRET_LENGTH) {
    throw new Error(
      `[env] BETTER_AUTH_SECRET must be at least ${MIN_BETTER_AUTH_SECRET_LENGTH} characters in production`
    )
  }

  requireNonEmpty("BETTER_AUTH_URL", process.env.BETTER_AUTH_URL)
  requireNonEmpty("CLIENT_ORIGIN", process.env.CLIENT_ORIGIN)
}
