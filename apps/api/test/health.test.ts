import http from "node:http"
import type { AddressInfo } from "node:net"
import { describe, expect, test } from "bun:test"
import type { Express } from "express"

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
): Promise<{ status: number; body: Record<string, string> }> {
  const server = http.createServer(app)

  await new Promise<void>((resolve) => {
    server.listen(0, resolve)
  })

  const { port } = server.address() as AddressInfo
  const response = await fetch(`http://127.0.0.1:${port}${requestPath}`)
  const body = (await response.json()) as Record<string, string>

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

describe("GET /api/health", () => {
  test("returns ok status", async () => {
    getTestEnv()

    const { createApp } = await import("../src/app.ts")
    const app = createApp()
    const { status, body } = await requestJson(app, "/api/health")

    expect(status).toBe(200)
    expect(body).toEqual({ status: "ok", service: "conmon-api" })
  })
})
