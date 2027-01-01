import { existsSync } from "node:fs"
import { join } from "node:path"
import { loadLocalEnv, type LocalEnv } from "./load-env"
import { isLocalStackEnabled, localStackGatewayUrl } from "./localstack"
import { PROJECT_ROOT } from "./project-root"

const ESC = "\u001b"
const BORDER = "═".repeat(50)
const LABEL_WIDTH = 20

const HOST_APPS: Array<{ path: string; label: string; url: string }> = [
  { path: "apps/web", label: "Web (Vite)", url: "http://127.0.0.1:5173" },
  { path: "apps/api", label: "API", url: "http://127.0.0.1:3000" },
]

export const CONMON_DEFAULT_NEXT_STEPS = [
  "bun run db:migrate                  # first time / schema changes",
  "bun run docker:infra:post-migrate   # after migrate (PowerSync)",
  "bun run seed",
  "bun dev",
  "bun run docker:infra:verify         # optional HTTP checks",
  "bun run email:dev                   # optional React Email :3001",
]

const LOCALSTACK_NEXT_STEP =
  "bun run aws:local:deploy            # after first LocalStack enable"

export type LocalInfraSummaryOptions = {
  nextSteps?: string[]
}

function padLabel(label: string): string {
  return label.padEnd(LABEL_WIDTH)
}

function supportsTerminalHyperlinks(): boolean {
  if (process.env.FORCE_HYPERLINK === "0") {
    return false
  }
  if (process.env.FORCE_HYPERLINK === "1") {
    return true
  }
  if (process.env.CI === "true" || process.env.CI === "1") {
    return false
  }
  return Boolean(
    process.env.WT_SESSION ||
    process.env.TERM_PROGRAM === "vscode" ||
    process.env.TERM_PROGRAM === "iTerm.app" ||
    process.env.TERM === "xterm-256color"
  )
}

function formatTerminalLink(url: string, label: string): string {
  if (!supportsTerminalHyperlinks()) {
    return label
  }
  return `${ESC}]8;;${url}${ESC}\\${label}${ESC}]8;;${ESC}\\`
}

function postgresUrls(env: LocalEnv): {
  browser: Array<{ label: string; url: string }>
  other: Array<{ label: string; url: string }>
  mailpitSmtp: string
} {
  const mailpitUiPort = env.MAILPIT_UI_PORT ?? "8025"
  const smtpPort = env.SMTP_PORT ?? "1025"
  const minioApiPort = env.MINIO_PORT ?? "9000"
  const minioConsolePort = env.MINIO_CONSOLE_PORT ?? "9001"
  const postgresPort = env.POSTGRES_HOST_PORT ?? "5434"
  const powersyncPort = env.POWERSYNC_HOST_PORT ?? "8080"

  const other: Array<{ label: string; url: string }> = [
    { label: "Postgres", url: `localhost:${postgresPort}` },
    { label: "MinIO API", url: `http://127.0.0.1:${minioApiPort}` },
    { label: "PowerSync", url: `http://127.0.0.1:${powersyncPort}` },
  ]

  if (isLocalStackEnabled(env)) {
    const localStackPort = env.LOCALSTACK_HOST_PORT ?? "4566"
    other.push({
      label: "LocalStack",
      url: localStackGatewayUrl(env),
    })
    other.push({
      label: "LocalStack health",
      url: `http://127.0.0.1:${localStackPort}/_localstack/health`,
    })
  }

  return {
    browser: [
      { label: "Mailpit inbox", url: `http://127.0.0.1:${mailpitUiPort}` },
      { label: "MinIO console", url: `http://127.0.0.1:${minioConsolePort}` },
    ],
    other,
    mailpitSmtp: `127.0.0.1:${smtpPort}`,
  }
}

function printHostApps(): void {
  const visibleApps = HOST_APPS.filter(({ path }) =>
    existsSync(join(PROJECT_ROOT, path))
  )
  const hasEmailPackage = existsSync(join(PROJECT_ROOT, "packages", "email"))

  if (visibleApps.length === 0 && !hasEmailPackage) {
    return
  }

  console.log("\n  Host apps (after bun dev):")
  for (const { label, url } of visibleApps) {
    console.log(`    ${padLabel(label)} ${formatTerminalLink(url, url)}`)
  }
  if (hasEmailPackage) {
    const emailUrl = "http://127.0.0.1:3001"
    console.log(
      `    ${padLabel("React Email")} ${formatTerminalLink(emailUrl, emailUrl)}  (bun run email:dev)`
    )
  }
}

function resolveNextSteps(env: LocalEnv, override?: string[]): string[] {
  if (override) {
    return override
  }
  if (isLocalStackEnabled(env)) {
    return [LOCALSTACK_NEXT_STEP, ...CONMON_DEFAULT_NEXT_STEPS]
  }
  return CONMON_DEFAULT_NEXT_STEPS
}

function printMinioLogins(env: LocalEnv, redactSecrets: boolean): void {
  console.log("\n  Logins (development only):")
  console.log("    MinIO console")
  if (redactSecrets) {
    console.log("      Username   (set in .env — hidden in CI)")
    console.log("      Password   (set in .env — hidden in CI)")
  } else {
    console.log(`      Username   ${env.MINIO_ACCESS_KEY ?? "minioadmin"}`)
    console.log(
      `      Password   ${env.MINIO_SECRET_KEY ?? "minioadminpassword"}`
    )
  }
  console.log("    Mailpit UI — no login")
}

function printSeedAdmin(env: LocalEnv): void {
  const seedEmail = env.SEED_ADMIN_EMAIL
  const seedPassword = env.SEED_ADMIN_PASSWORD
  const seedName = env.SEED_ADMIN_NAME
  if (!seedEmail && !seedPassword) {
    return
  }
  console.log("\n  App sign-in (after migrate + seed):")
  if (seedEmail) {
    console.log(`    ${padLabel("Email")} ${seedEmail}`)
  }
  if (seedPassword) {
    console.log(`    ${padLabel("Password")} ${seedPassword}`)
  }
  if (seedName) {
    console.log(`    ${padLabel("Name")} ${seedName}`)
  }
}

export function printLocalInfraSummary(
  options: LocalInfraSummaryOptions = {}
): void {
  const env = loadLocalEnv()
  const urls = postgresUrls(env)
  const nextSteps = resolveNextSteps(env, options.nextSteps)
  const redactSecrets = process.env.CI === "true" || process.env.CI === "1"

  console.log(`\n${BORDER}`)
  console.log("  Local dev — quick access (copy-friendly)")
  console.log(BORDER)
  console.log("\n  Open in browser (Ctrl+click where supported):")

  for (const { label, url } of urls.browser) {
    console.log(`    ${padLabel(label)} ${formatTerminalLink(url, url)}`)
  }

  console.log("\n  Other host endpoints:")
  for (const { label, url } of urls.other) {
    console.log(`    ${padLabel(label)} ${url}`)
  }
  console.log(`    ${padLabel("Mailpit SMTP")} ${urls.mailpitSmtp}`)

  printHostApps()
  printMinioLogins(env, redactSecrets)
  printSeedAdmin(env)

  console.log("\n  Next steps:")
  for (const step of nextSteps) {
    console.log(`    ${step}`)
  }
  console.log(`${BORDER}\n`)
}
