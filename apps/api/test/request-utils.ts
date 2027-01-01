import http from "node:http"
import type { AddressInfo } from "node:net"
import type { Express } from "express"

export function getTestEnv(): void {
  process.env.DATABASE_URL =
    process.env.DATABASE_URL ??
    "postgresql://ci:ci@localhost:5432/conmon_ci?schema=public"
  process.env.BETTER_AUTH_SECRET =
    process.env.BETTER_AUTH_SECRET ??
    "ci-test-better-auth-secret-min-32-chars-long"
  process.env.BETTER_AUTH_URL = process.env.BETTER_AUTH_URL ?? "http://localhost:3000"
  process.env.CLIENT_ORIGIN = process.env.CLIENT_ORIGIN ?? "http://localhost:5173"
  process.env.PG_BOSS_DISABLED = process.env.PG_BOSS_DISABLED ?? "true"
  process.env.OPENAI_API_KEY = process.env.OPENAI_API_KEY ?? "sk-test-ci-dummy"
}

export function createSessionResult(
  appRole: string,
  options: { canCreateSites?: boolean; userId?: string } = {}
) {
  const now = new Date()
  const userId = options.userId ?? "user-1"

  return {
    session: {
      id: "session-1",
      userId,
      expiresAt: now,
      token: "token",
      createdAt: now,
      updatedAt: now,
      ipAddress: "127.0.0.1",
      userAgent: "test",
    },
    user: {
      id: userId,
      email: `${appRole.toLowerCase()}@test.com`,
      name: appRole,
      emailVerified: true,
      createdAt: now,
      updatedAt: now,
      image: null,
      appRole,
      canCreateSites: options.canCreateSites ?? false,
    },
  }
}

export async function requestJson(
  app: Express,
  requestPath: string,
  options: { method?: string; body?: unknown } = {}
): Promise<{ status: number; body: Record<string, unknown> | null }> {
  const server = http.createServer(app)

  await new Promise<void>((resolve) => {
    server.listen(0, resolve)
  })

  const { port } = server.address() as AddressInfo
  const response = await fetch(`http://127.0.0.1:${port}${requestPath}`, {
    method: options.method ?? "GET",
    headers: options.body
      ? { "content-type": "application/json" }
      : undefined,
    body: options.body ? JSON.stringify(options.body) : undefined,
  })

  const rawBody = await response.text()
  const body =
    rawBody.length === 0 ? null : (JSON.parse(rawBody) as Record<string, unknown>)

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
