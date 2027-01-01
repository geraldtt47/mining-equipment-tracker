import { createContext, useContext } from "react"
import type { PowerSyncDatabase } from "@powersync/web"

export type PowerSyncDbContextValue = {
  database: PowerSyncDatabase | null
  initErrorMessage: string | null
}

const defaultValue: PowerSyncDbContextValue = {
  database: null,
  initErrorMessage: null,
}

const PowerSyncDbContext = createContext<PowerSyncDbContextValue>(defaultValue)

export const PowerSyncDbProvider = PowerSyncDbContext.Provider

export function usePowerSyncDb(): PowerSyncDatabase | null {
  return useContext(PowerSyncDbContext).database
}

export function usePowerSyncInitError(): string | null {
  return useContext(PowerSyncDbContext).initErrorMessage
}
