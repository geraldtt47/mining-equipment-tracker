import { prisma as defaultPrisma } from "@repo/database"

export type AppPrismaClient = typeof defaultPrisma

export let prisma: AppPrismaClient = defaultPrisma

export function setPrismaForTests(client: AppPrismaClient): void {
  prisma = client
}

export function resetPrismaForTests(): void {
  prisma = defaultPrisma
}
