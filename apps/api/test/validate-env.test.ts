import { afterEach, describe, expect, test } from "bun:test"

import { validateProductionEnv } from "../src/lib/validate-env"

const originalEnv = { ...process.env }

afterEach(() => {
  process.env = { ...originalEnv }
})

describe("validateProductionEnv", () => {
  test("does nothing outside production", () => {
    process.env.NODE_ENV = "development"
    delete process.env.DATABASE_URL
    delete process.env.BETTER_AUTH_SECRET

    expect(() => {
      validateProductionEnv()
    }).not.toThrow()
  })

  test("requires core auth and database vars in production", () => {
    process.env.NODE_ENV = "production"
    process.env.DATABASE_URL = "postgresql://user:pass@localhost:5432/conmon_db"
    process.env.BETTER_AUTH_SECRET = "short"
    process.env.BETTER_AUTH_URL = "https://tracker.example.com"
    process.env.CLIENT_ORIGIN = "https://tracker.example.com"

    expect(() => {
      validateProductionEnv()
    }).toThrow(/BETTER_AUTH_SECRET must be at least 32 characters/)
  })

  test("accepts valid production env", () => {
    process.env.NODE_ENV = "production"
    process.env.DATABASE_URL = "postgresql://user:pass@localhost:5432/conmon_db"
    process.env.BETTER_AUTH_SECRET = "production-secret-with-enough-characters"
    process.env.BETTER_AUTH_URL = "https://tracker.example.com"
    process.env.CLIENT_ORIGIN = "https://tracker.example.com"

    expect(() => {
      validateProductionEnv()
    }).not.toThrow()
  })
})
