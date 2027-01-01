import { z } from "zod"

/** Mirrors Prisma `AppRole` — used for web RBAC and API middleware (Phase 1). */
export const appRoleSchema = z.enum(["ADMIN", "MANAGER", "ARTISAN"])

export type AppRole = z.infer<typeof appRoleSchema>
