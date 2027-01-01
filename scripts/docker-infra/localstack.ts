import type { LocalEnv } from "./load-env"

const TRUTHY = new Set(["1", "true", "yes", "on"])

export function isLocalStackEnabled(env: LocalEnv): boolean {
  const value = env.LOCALSTACK_ENABLED?.trim().toLowerCase()
  if (!value) {
    return false
  }
  return TRUTHY.has(value)
}

export function localStackGatewayUrl(env: LocalEnv): string {
  const hostPort = env.LOCALSTACK_HOST_PORT ?? "4566"
  return `http://127.0.0.1:${hostPort}`
}

export function localStackHealthUrl(env: LocalEnv): string {
  return `${localStackGatewayUrl(env)}/_localstack/health`
}
