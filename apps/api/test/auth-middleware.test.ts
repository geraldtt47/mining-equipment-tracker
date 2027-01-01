import { afterEach, describe, expect, spyOn, test } from "bun:test"
import http from "node:http"
import type { AddressInfo } from "node:net"
import type { Express } from "express"
import { getAuth } from "@repo/auth"

function getTestEnv(): void {
  process.env.DATABASE_URL =
    process.env.DATABASE_URL ??
    "postgresql://conmon:conmon_dev_password@localhost:5434/conmon_db?schema=public"
  process.env.BETTER_AUTH_SECRET =
    process.env.BETTER_AUTH_SECRET ??
    "test-secret-at-least-32-characters-long!!"
  process.env.BETTER_AUTH_URL = process.env.BETTER_AUTH_URL ?? "http://localhost:3000"
  process.env.CLIENT_ORIGIN = process.env.CLIENT_ORIGIN ?? "http://localhost:5173"
}

async function requestJson(
  app: Express,
  requestPath: string
): Promise<{ status: number; body: Record<string, unknown> }> {
  const server = http.createServer(app)

  await new Promise<void>((resolve) => {
    server.listen(0, resolve)
  })

  const { port } = server.address() as AddressInfo
  const response = await fetch(`http://127.0.0.1:${port}${requestPath}`)
  const body = (await response.json()) as Record<string, unknown>

  await new Promise<void>((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error)
        return
      }
      resolve()
    })
  })

  return { status: response.status, body }
}

function createSessionResult(appRole: string) {
  const now = new Date()

  return {
    session: {
      id: "session-1",
      userId: "user-1",
      expiresAt: now,
      token: "token",
      createdAt: now,
      updatedAt: now,
      ipAddress: "127.0.0.1",
      userAgent: "test",
    },
    user: {
      id: "user-1",
      email: "admin@admin.com",
      name: "Admin",
      emailVerified: true,
      createdAt: now,
      updatedAt: now,
      image: null,
      appRole,
    },
  }
}

describe("API auth middleware", () => {
  afterEach(() => {
    const auth = getAuth()
    const getSession = auth.api.getSession as { mockRestore?: () => void }
    getSession.mockRestore?.()
  })

  test("GET /api/me returns the session user including image", async () => {
    getTestEnv()
    const sessionResult = createSessionResult("ADMIN")
    spyOn(getAuth().api, "getSession").mockResolvedValue({
      ...sessionResult,
      user: {
        ...sessionResult.user,
        image: "http://localhost:9000/conmon-inspections/avatars/user-1.jpg",
      },
    } as never)

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status, body } = await requestJson(app, "/api/me")
    const user = body.user as Record<string, unknown>

    expect(status).toBe(200)
    expect(user).toEqual({
      id: "user-1",
      email: "admin@admin.com",
      name: "Admin",
      appRole: "ADMIN",
      canCreateSites: false,
      image: "http://localhost:9000/conmon-inspections/avatars/user-1.jpg",
    })
  })

  test("GET /api/me returns 401 without a session", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(null)

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status, body } = await requestJson(app, "/api/me")

    expect(status).toBe(401)
    expect(body.error).toBe("Unauthorized")
  })

  test("GET /api/rbac/admin returns 403 for artisan", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("ARTISAN") as never
    )

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status, body } = await requestJson(app, "/api/rbac/admin")

    expect(status).toBe(403)
    expect(body.error).toBe("Forbidden")
  })

  test("GET /api/rbac/admin returns 200 for admin", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("ADMIN") as never
    )

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status, body } = await requestJson(app, "/api/rbac/admin")

    expect(status).toBe(200)
    expect(body).toEqual({ ok: true })
  })

  test("GET /api/rbac/manager allows manager", async () => {
    getTestEnv()
    spyOn(getAuth().api, "getSession").mockResolvedValue(
      createSessionResult("MANAGER") as never
    )

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status, body } = await requestJson(app, "/api/rbac/manager")

    expect(status).toBe(200)
    expect(body).toEqual({ ok: true })
  })
})
