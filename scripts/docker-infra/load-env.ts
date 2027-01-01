import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { PROJECT_ROOT } from "./project-root"

export type LocalEnv = Record<string, string>

const DEFAULTS: LocalEnv = {
  SMTP_PORT: "1025",
  MAILPIT_UI_PORT: "8025",
  MINIO_PORT: "9000",
  MINIO_CONSOLE_PORT: "9001",
  POWERSYNC_HOST_PORT: "8080",
  LOCALSTACK_HOST_PORT: "4566",
  LOCALSTACK_SERVICES: "s3,sqs,sns,lambda,dynamodb,secretsmanager",
  POSTGRES_USER: "conmon",
  POSTGRES_PASSWORD: "conmon_dev_password",
  POSTGRES_DB: "conmon_db",
  MINIO_ACCESS_KEY: "minioadmin",
  MINIO_SECRET_KEY: "minioadminpassword",
}

export function parseEnvFile(content: string): LocalEnv {
  const env: LocalEnv = {}
  for (const line of content.split(/\r?\n/u)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith("#")) {
      continue
    }
    const separatorIndex = trimmed.indexOf("=")
    if (separatorIndex === -1) {
      continue
    }
    const key = trimmed.slice(0, separatorIndex).trim()
    let value = trimmed.slice(separatorIndex + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    env[key] = value
  }
  return env
}

function applyPostgresFromDatabaseUrl(
  merged: LocalEnv,
  databaseUrl: string
): void {
  try {
    const parsed = new URL(databaseUrl.replace(/^postgresql:/u, "http:"))
    if (parsed.port) {
      merged.POSTGRES_HOST_PORT = parsed.port
    }
    if (parsed.username) {
      merged.POSTGRES_USER = decodeURIComponent(parsed.username)
    }
    if (parsed.password) {
      merged.POSTGRES_PASSWORD = decodeURIComponent(parsed.password)
    }
    const [databaseName] = parsed.pathname.replace(/^\//u, "").split("?")
    if (databaseName) {
      merged.POSTGRES_DB = databaseName
    }
  } catch {
    // keep defaults
  }
}

function applyPowerSyncHostPortFromUrl(
  merged: LocalEnv,
  powersyncUrl: string
): void {
  try {
    const parsed = new URL(powersyncUrl)
    if (parsed.port) {
      merged.POWERSYNC_HOST_PORT = parsed.port
    }
  } catch {
    // keep default
  }
}

export function loadLocalEnv(): LocalEnv {
  const envPath = join(PROJECT_ROOT, ".env")
  const merged: LocalEnv = { ...DEFAULTS }

  if (existsSync(envPath)) {
    Object.assign(merged, parseEnvFile(readFileSync(envPath, "utf8")))
  }

  const databaseUrl = merged.DATABASE_URL
  if (databaseUrl) {
    applyPostgresFromDatabaseUrl(merged, databaseUrl)
  }

  if (!merged.POSTGRES_HOST_PORT) {
    merged.POSTGRES_HOST_PORT = "5434"
  }

  const powersyncUrl = merged.POWERSYNC_URL
  if (powersyncUrl) {
    applyPowerSyncHostPortFromUrl(merged, powersyncUrl)
  }

  return merged
}
