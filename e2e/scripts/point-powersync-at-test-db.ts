import { ensurePowerSyncUsesTestDatabase } from "../lib/ensure-powersync-test-db"
import { loadTestEnv, requireTestDatabaseUrl } from "../lib/load-test-env"

loadTestEnv()

const databaseUrl = requireTestDatabaseUrl()

await ensurePowerSyncUsesTestDatabase(databaseUrl)
