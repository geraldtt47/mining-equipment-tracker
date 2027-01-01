import { column, Table } from "@powersync/web"

import { hierarchyPowerSyncTables } from "@repo/domain-hierarchy/offline"

const columnType = {
  text: column.text,
  integer: column.integer,
} as const

export function buildHierarchyPowerSyncTables(): Record<string, Table> {
  const tables: Record<string, Table> = {}

  for (const tableDefinition of Object.values(hierarchyPowerSyncTables)) {
    const columnDefinitions: Record<string, typeof column.text> = {}
    for (const columnName of tableDefinition.columns) {
      const columnKind = columnName === "sort_order" ? "integer" : "text"
      columnDefinitions[columnName] = columnType[columnKind]
    }
    tables[tableDefinition.name] = new Table(columnDefinitions)
  }

  return tables
}
