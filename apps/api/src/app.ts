import path from "node:path"
import { fileURLToPath } from "node:url"
import cors from "cors"
import express, { type Express } from "express"
import { toNodeHandler } from "better-auth/node"
import { getAuth } from "@repo/auth"
import { requireAppRole, requireSession, getRequestAuthUser } from "./lib/auth-middleware"
import { sitesRouter } from "./routes/sites"
import { siteAnalyticsRouter } from "./routes/site-analytics"
import { artisanInspectionsRouter } from "./routes/artisan-inspections"
import { inspectionsRouter } from "./routes/inspections"
import { sectionsRouter } from "./routes/sections"
import { cellsRouter } from "./routes/cells"
import { componentsRouter } from "./routes/components"
import { assignmentsRouter } from "./routes/assignments"
import { usersRouter } from "./routes/users"
import { powersyncRouter } from "./routes/powersync"
import { mediaRouter } from "./routes/media"
import { breakdownReportsRouter } from "./routes/breakdown-reports"
import { notificationSettingsRouter } from "./routes/notification-settings"
import { aiRouter } from "./routes/ai"
import { auditLogsRouter } from "./routes/audit-logs"
import { systemSettingsRouter } from "./routes/system-settings"
import { getCachedStorageQuotaStatus } from "./lib/storage-quota"

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export function createApp(): Express {
  const app = express()
  const auth = getAuth()
  const clientOrigin = process.env.CLIENT_ORIGIN ?? "http://localhost:5173"

  if (process.env.TRUST_PROXY === "true" || process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1)
  }

  app.use(
    cors({
      origin: clientOrigin,
      credentials: true,
    })
  )

  app.get("/api/health", (_request, response) => {
    const storageStatus = getCachedStorageQuotaStatus()
    const payload: Record<string, unknown> = {
      status: "ok",
      service: "conmon-api",
    }

    if (storageStatus?.isWarning) {
      payload.storageWarning = true
    }

    response.json(payload)
  })

  // Express 5 / path-to-regexp v8 requires a named wildcard (not bare `*`).
  // Mount Better Auth before JSON parsing so the handler receives the raw body.
  app.all("/api/auth/*path", toNodeHandler(auth))

  app.use(express.json())

  app.get("/api/me", requireSession, (request, response) => {
    const authUser = getRequestAuthUser(request)
    response.json({
      user: {
        id: authUser?.id,
        email: authUser?.email,
        name: authUser?.name,
        appRole: authUser?.appRole ?? null,
        canCreateSites: Boolean(authUser?.canCreateSites),
        image: authUser?.image ?? null,
      },
    })
  })

  app.get("/api/rbac/admin", ...requireAppRole("ADMIN"), (_request, response) => {
    response.json({ ok: true })
  })

  app.get(
    "/api/rbac/manager",
    ...requireAppRole("ADMIN", "MANAGER"),
    (_request, response) => {
      response.json({ ok: true })
    }
  )

  app.use(artisanInspectionsRouter)
  app.use("/api/sites", siteAnalyticsRouter)
  app.use("/api/sites", inspectionsRouter)
  app.use("/api/sites", sitesRouter)
  app.use(sectionsRouter)
  app.use(componentsRouter)
  app.use(cellsRouter)
  app.use(assignmentsRouter)
  app.use(usersRouter)
  app.use(powersyncRouter)
  app.use(mediaRouter)
  app.use(breakdownReportsRouter)
  app.use(notificationSettingsRouter)
  app.use(aiRouter)
  app.use(auditLogsRouter)
  app.use(systemSettingsRouter)

  const webDistPath = path.resolve(__dirname, "../../web/dist")
  if (process.env.NODE_ENV === "production") {
    app.use(express.static(webDistPath))
    app.get(/^(?!\/api).*/, (_request, response) => {
      response.sendFile(path.join(webDistPath, "index.html"))
    })
  }

  return app
}
