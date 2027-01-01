import { useEffect, useState, type ReactNode } from "react"
import { PowerSyncContext } from "@powersync/react"
import { PowerSyncDatabase } from "@powersync/web"

import { appSchema } from "./app-schema"
import { authClient } from "../auth-client.ts"
import { ConmonBackendConnector } from "./connector"
import { purgeForeignInspectionCrud } from "./inspection-crud-ownership"
import { countPendingCrud } from "./inspection-repo"
import { flushPendingPhotoUploads } from "./photo-sync"
import { PowerSyncDbProvider } from "./powersync-context"
import {
  getSharedPowerSyncDatabase,
  resetPowerSyncLocalData,
  setSharedPowerSyncDatabase,
} from "./powersync-singleton"
import { isPowerSyncUploadRateLimited } from "./powersync-upload-http"
import { drainPendingCrud } from "./sync-drain"
import {
  hasPowerSyncUserSessionChanged,
  setPowerSyncUploadActor,
  storePowerSyncUserId,
} from "./upload-actor"

const BACKGROUND_DRAIN_INTERVAL_MS = 8000

async function maybeResetOfflineDataFromQuery(): Promise<boolean> {
  if (!import.meta.env.DEV) {
    return false
  }

  const params = new URLSearchParams(window.location.search)
  if (!params.has("reset-offline")) {
    return false
  }

  params.delete("reset-offline")
  const nextSearch = params.toString()
  const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}${window.location.hash}`
  window.history.replaceState({}, "", nextUrl)

  await resetPowerSyncLocalData()
  return true
}

async function getPowerSyncDatabase(): Promise<PowerSyncDatabase> {
  const existingDatabase = getSharedPowerSyncDatabase()
  if (existingDatabase) {
    return existingDatabase
  }

  const database = new PowerSyncDatabase({
    schema: appSchema,
    database: {
      dbFilename: "conmon-powersync-v2.db",
    },
  })
  await database.init()
  await database.connect(new ConmonBackendConnector())
  setSharedPowerSyncDatabase(database)
  return database
}

function registerPhotoFlushOnReconnect(
  database: PowerSyncDatabase
): () => void {
  function handleOnline() {
    if (isPowerSyncUploadRateLimited()) {
      return
    }

    void flushPendingPhotoUploads(database)
    void drainPendingCrud(database).catch((error) => {
      console.warn("CRUD drain on reconnect failed", error)
    })
  }

  window.addEventListener("online", handleOnline)
  return () => {
    window.removeEventListener("online", handleOnline)
  }
}

function registerBackgroundCrudDrain(database: PowerSyncDatabase): () => void {
  let draining = false

  const intervalId = window.setInterval(() => {
    if (!navigator.onLine || draining) {
      return
    }

    void (async () => {
      if (isPowerSyncUploadRateLimited()) {
        return
      }

      const pendingCount = await countPendingCrud(database)
      if (pendingCount === 0) {
        return
      }

      draining = true
      try {
        await drainPendingCrud(database)
      } catch (error) {
        if (navigator.onLine) {
          console.warn("Background CRUD drain failed", error)
        }
      } finally {
        draining = false
      }
    })()
  }, BACKGROUND_DRAIN_INTERVAL_MS)

  return () => {
    window.clearInterval(intervalId)
  }
}

export function PowerSyncAppProvider({ children }: { children: ReactNode }) {
  const [database, setDatabase] = useState<PowerSyncDatabase | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const { data: session } = authClient.useSession()
  const sessionUserId = session?.user?.id ?? null

  useEffect(() => {
    setPowerSyncUploadActor(sessionUserId)
  }, [sessionUserId])

  useEffect(() => {
    if (!database || !sessionUserId) {
      return
    }

    let cancelled = false

    void (async () => {
      if (hasPowerSyncUserSessionChanged(sessionUserId)) {
        await purgeForeignInspectionCrud(database, sessionUserId)
      }

      if (!cancelled) {
        storePowerSyncUserId(sessionUserId)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [database, sessionUserId])

  useEffect(() => {
    let cancelled = false
    let removePhotoFlushListener: (() => void) | undefined
    let removeBackgroundDrainListener: (() => void) | undefined

    const timeoutId = window.setTimeout(() => {
      void maybeResetOfflineDataFromQuery()
        .then((didReset) => {
          if (didReset || cancelled) {
            return null
          }

          return getPowerSyncDatabase()
        })
        .then((instance) => {
          if (!instance || cancelled) {
            return
          }

          setDatabase(instance)
          removePhotoFlushListener = registerPhotoFlushOnReconnect(instance)
          removeBackgroundDrainListener = registerBackgroundCrudDrain(instance)
        })
        .catch(() => {
          if (!cancelled) {
            setErrorMessage(
              "Offline sync is unavailable in this browser session."
            )
          }
        })
    }, 0)

    return () => {
      cancelled = true
      window.clearTimeout(timeoutId)
      removePhotoFlushListener?.()
      removeBackgroundDrainListener?.()
    }
  }, [])

  if (errorMessage) {
    return (
      <PowerSyncDbProvider
        value={{ database: null, initErrorMessage: errorMessage }}
      >
        {children}
      </PowerSyncDbProvider>
    )
  }

  if (!database) {
    return (
      <PowerSyncDbProvider value={{ database: null, initErrorMessage: null }}>
        {children}
      </PowerSyncDbProvider>
    )
  }

  return (
    <PowerSyncContext.Provider value={database}>
      <PowerSyncDbProvider value={{ database, initErrorMessage: null }}>
        {children}
      </PowerSyncDbProvider>
    </PowerSyncContext.Provider>
  )
}
