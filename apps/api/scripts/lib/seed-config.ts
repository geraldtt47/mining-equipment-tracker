import type { AppRole } from "@repo/database"

export type SeedUserConfig = {
  email: string
  password: string
  name: string
  appRole: AppRole
  orgRole: string
  authRole: string
}

function envOrDefault(value: string | undefined, fallback: string): string {
  if (!value || value.trim() === "") {
    return fallback
  }
  return value
}

export const seedConfig = {
  orgName: envOrDefault(process.env.SEED_ORG_NAME, "ConMon"),
  orgSlug: envOrDefault(process.env.SEED_ORG_SLUG, "conmon"),
  admin: {
    email: envOrDefault(process.env.SEED_ADMIN_EMAIL, "admin@admin.com"),
    password: envOrDefault(process.env.SEED_ADMIN_PASSWORD, "password123"),
    name: envOrDefault(process.env.SEED_ADMIN_NAME, "ConMon Admin"),
    appRole: "ADMIN" as const,
    orgRole: "owner",
    authRole: "admin",
  },
  manager: {
    email: envOrDefault(process.env.SEED_MANAGER_EMAIL, "manager@manager.com"),
    password: envOrDefault(process.env.SEED_MANAGER_PASSWORD, "password123"),
    name: envOrDefault(process.env.SEED_MANAGER_NAME, "ConMon Manager"),
    appRole: "MANAGER" as const,
    orgRole: "admin",
    authRole: "user",
  },
  artisan: {
    email: envOrDefault(process.env.SEED_ARTISAN_EMAIL, "artisan@artisan.com"),
    password: envOrDefault(process.env.SEED_ARTISAN_PASSWORD, "password123"),
    name: envOrDefault(process.env.SEED_ARTISAN_NAME, "ConMon Artisan"),
    appRole: "ARTISAN" as const,
    orgRole: "member",
    authRole: "user",
  },
}

export const demoUserConfigs: SeedUserConfig[] = [
  seedConfig.admin,
  seedConfig.manager,
  seedConfig.artisan,
]

export const e2eReferenceSiteSlug = "valterra-platinum"
