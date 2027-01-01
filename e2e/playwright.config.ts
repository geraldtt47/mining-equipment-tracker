import { defineConfig, devices } from "@playwright/test"
import path from "path"
import { fileURLToPath } from "url"

import { loadTestEnv } from "./lib/load-test-env"

const e2eRoot = path.dirname(fileURLToPath(import.meta.url))

loadTestEnv()

const testBaseUrl =
  process.env.PLAYWRIGHT_TEST_BASE_URL || "http://localhost:5173"

function buildWebServerEnv(): Record<string, string> {
  const sharedEnv: Record<string, string> = {
    BETTER_AUTH_URL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
    CLIENT_ORIGIN: process.env.CLIENT_ORIGIN || "http://localhost:5173",
    RATE_LIMIT_DISABLED: process.env.RATE_LIMIT_DISABLED || "true",
    PG_BOSS_DISABLED: process.env.PG_BOSS_DISABLED || "true",
  }

  for (const [key, value] of Object.entries(process.env)) {
    if (value !== undefined) {
      sharedEnv[key] = value
    }
  }

  return sharedEnv
}

export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: [["html"], ["list"]],
  timeout: 60 * 1000,

  use: {
    baseURL: testBaseUrl,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },

  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    {
      name: "tablet",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 768, height: 1024 },
      },
    },
  ],

  webServer: {
    command: "bun dev",
    cwd: path.resolve(e2eRoot, ".."),
    url: testBaseUrl,
    reuseExistingServer:
      !process.env.CI && process.env.E2E_REUSE_DEV_SERVER === "1",
    timeout: 120 * 1000,
    env: buildWebServerEnv(),
  },

  globalSetup: path.resolve(e2eRoot, "./lib/global-setup.ts"),
  globalTeardown: path.resolve(e2eRoot, "./lib/global-teardown.ts"),
})
