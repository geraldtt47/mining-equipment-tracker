import { authClient } from "../auth-client.ts"

const SYNC_USER_ID_STORAGE_KEY = "conmon-powersync-user-id"

let currentArtisanId: string | null = null

export function setPowerSyncUploadActor(userId: string | null): void {
  currentArtisanId = userId
}

export function getPowerSyncUploadActor(): string | null {
  return currentArtisanId
}

/** Resolve the signed-in artisan even before React session effects run. */
export async function resolvePowerSyncUploadActor(): Promise<string | null> {
  if (currentArtisanId) {
    return currentArtisanId
  }

  try {
    const session = await authClient.getSession()
    const userId = session.data?.user?.id ?? null
    if (userId) {
      currentArtisanId = userId
    }
    return userId
  } catch {
    return null
  }
}

export function getStoredPowerSyncUserId(): string | null {
  try {
    return localStorage.getItem(SYNC_USER_ID_STORAGE_KEY)
  } catch {
    return null
  }
}

export function storePowerSyncUserId(userId: string): void {
  try {
    localStorage.setItem(SYNC_USER_ID_STORAGE_KEY, userId)
  } catch {
    // Ignore storage failures; uploads still gate on the in-memory actor.
  }
}

export function clearStoredPowerSyncUserId(): void {
  try {
    localStorage.removeItem(SYNC_USER_ID_STORAGE_KEY)
  } catch {
    // Ignore storage failures during sign-out.
  }
}

export function hasPowerSyncUserSessionChanged(userId: string): boolean {
  const storedUserId = getStoredPowerSyncUserId()
  return storedUserId !== null && storedUserId !== userId
}
