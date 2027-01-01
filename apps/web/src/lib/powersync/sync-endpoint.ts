let cachedEndpoint: string | null = null

export function setPowerSyncEndpoint(endpoint: string): void {
  cachedEndpoint = endpoint
}

export function clearPowerSyncEndpoint(): void {
  cachedEndpoint = null
}

export function getPowerSyncEndpoint(): string | null {
  if (cachedEndpoint) {
    return cachedEndpoint
  }

  if (import.meta.env.DEV) {
    return `${window.location.origin}/powersync`
  }

  const configured = import.meta.env.VITE_POWERSYNC_URL as string | undefined
  return configured ?? null
}
