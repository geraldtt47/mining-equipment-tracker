/** Platform-agnostic local SQLite access (PowerSync or future native clients). */
export interface LocalDbPort {
  get<Row>(sql: string, params?: unknown[]): Promise<Row | null>
  all<Row>(sql: string, params?: unknown[]): Promise<Row[]>
  execute(sql: string, params?: unknown[]): Promise<void>
}
