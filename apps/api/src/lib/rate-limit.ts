import rateLimit, { type RateLimitRequestHandler } from "express-rate-limit"
import type { Request, RequestHandler } from "express"

import { getRequestAuthUser } from "./auth-middleware"
import { getRequestOrgContext } from "./org-context"

const FIFTEEN_MINUTES_MS = 15 * 60 * 1000
const ONE_HOUR_MS = 60 * 60 * 1000

type EndpointRateLimitConfig = {
  endpointName: string
  windowMs: number
  max: number
  message: string
}

function isRateLimitDisabled(): boolean {
  return process.env.RATE_LIMIT_DISABLED === "true"
}

function parsePositiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback
  }

  return Math.floor(parsed)
}

function buildRateLimitKey(request: Request): string {
  const orgContext = getRequestOrgContext(request)
  const authUser = getRequestAuthUser(request)

  if (orgContext && authUser) {
    return `${orgContext.organizationId}:${authUser.id}`
  }

  if (authUser) {
    return authUser.id
  }

  return request.ip ?? "unknown"
}

function createEndpointRateLimiter(
  options: EndpointRateLimitConfig
): RateLimitRequestHandler {
  return rateLimit({
    windowMs: options.windowMs,
    max: options.max,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => isRateLimitDisabled(),
    keyGenerator: (request) =>
      `${options.endpointName}:${buildRateLimitKey(request)}`,
    handler: (_request, response) => {
      response.status(429).json({
        error: "TooManyRequests",
        message: options.message,
      })
    },
  })
}

const DEFAULT_POWERSYNC_UPLOAD_MAX =
  process.env.NODE_ENV === "production" ? 120 : 1_200

function readPowersyncUploadConfig(): EndpointRateLimitConfig {
  return {
    endpointName: "powersync-upload",
    windowMs: parsePositiveInt(
      process.env.RATE_LIMIT_POWERSYNC_UPLOAD_WINDOW_MS,
      FIFTEEN_MINUTES_MS
    ),
    max: parsePositiveInt(
      process.env.RATE_LIMIT_POWERSYNC_UPLOAD_MAX,
      DEFAULT_POWERSYNC_UPLOAD_MAX
    ),
    message: "Too many PowerSync upload requests. Please retry later.",
  }
}

function readAiQueryConfig(): EndpointRateLimitConfig {
  return {
    endpointName: "ai-query",
    windowMs: parsePositiveInt(
      process.env.RATE_LIMIT_AI_QUERY_WINDOW_MS,
      ONE_HOUR_MS
    ),
    max: parsePositiveInt(process.env.RATE_LIMIT_AI_QUERY_MAX, 30),
    message:
      "AI query rate limit exceeded. Please wait before submitting more queries.",
  }
}

function createLazyRateLimiter(
  readConfig: () => EndpointRateLimitConfig
): RequestHandler {
  let activeLimiter: RateLimitRequestHandler | undefined
  let activeConfigKey: string | undefined

  return (request, response, next) => {
    const config = readConfig()
    const configKey = `${config.endpointName}:${config.max}:${config.windowMs}:${isRateLimitDisabled()}`

    if (!activeLimiter || activeConfigKey !== configKey) {
      activeLimiter = createEndpointRateLimiter(config)
      activeConfigKey = configKey
    }

    return activeLimiter(request, response, next)
  }
}

export const powersyncUploadRateLimit: RequestHandler = createLazyRateLimiter(
  readPowersyncUploadConfig
)
export const aiQueryRateLimit: RequestHandler =
  createLazyRateLimiter(readAiQueryConfig)
