import path from "node:path"
import { fileURLToPath } from "node:url"
import { config } from "dotenv"
import { defineConfig } from "prisma/config"

import { resolveDatabaseUrl } from "./src/resolve-database-url.js"

// Local dev: load root `.env` when DATABASE_URL is not already set (CI exports it).
const configDir = path.dirname(fileURLToPath(import.meta.url))
config({ path: path.resolve(configDir, "../../.env") })

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "bun prisma/seed.ts",
  },
  datasource: {
    url: resolveDatabaseUrl(),
  },
})
