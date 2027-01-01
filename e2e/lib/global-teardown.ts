import type { FullConfig } from "@playwright/test"

import { loadTestEnv } from "./load-test-env"

async function globalTeardown(_config: FullConfig) {
  console.log("\n🧹 Starting global teardown...\n")

  loadTestEnv()

  try {
    console.log(
      "✅ Teardown completed (test DB left intact — run `bun run e2e:db:reset` to wipe)"
    )
  } catch (error) {
    console.error("❌ Global teardown failed:", error)
  }
}

export default globalTeardown
