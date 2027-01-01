import type { PowerSyncDatabase } from "@powersync/web"

import type { LocalDbPort } from "@repo/shared/local-db"

export function createLocalDbPort(database: PowerSyncDatabase): LocalDbPort {
  return {
    async get<Row>(sql: string, params: unknown[] = []): Promise<Row | null> {
      const row = await database.getOptional<Row>(sql, params)
      return row ?? null
    },
    async all<Row>(sql: string, params: unknown[] = []): Promise<Row[]> {
      return database.getAll<Row>(sql, params)
    },
    async execute(sql: string, params: unknown[] = []): Promise<void> {
      await database.execute(sql, params)
    },
  }
}
