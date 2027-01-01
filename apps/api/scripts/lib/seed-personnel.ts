import { readFile } from "node:fs/promises"
import path from "node:path"
import type { Auth } from "@repo/auth"
import { prisma } from "@repo/database"

import { hashPassword } from "better-auth/crypto"

import {
  MINING_DEMO_ARTISANS,
  MINING_DEMO_MANAGERS,
  MINING_DEMO_PERSONNEL,
  type MiningDemoPersonnelFixture,
} from "../fixtures/mining-demo.fixture"
import { ensureUser } from "./seed-users"
import { getPlaceholderImagesRoot } from "./seed-helpers"
import { putObjectBytes } from "../../src/lib/minio"
import { buildAssignmentScopeKey } from "@repo/domain-assignments/schemas"

const CREDENTIAL_PROVIDER_ID = "credential"
const AVATAR_PREFIX = "seed/avatars"

export async function seedMiningDemoPersonnel(
  auth: Auth,
  organizationId: string,
  options: { syncPasswords?: boolean } = {}
): Promise<Map<string, string>> {
  const emailToUserId = new Map<string, string>()

  for (const person of MINING_DEMO_PERSONNEL) {
    await ensureUser(auth, person, organizationId, {
      syncPassword: options.syncPasswords ?? false,
    })

    const user = await prisma.user.findUniqueOrThrow({
      where: { email: person.email },
    })

    if (person.avatarFile) {
      const avatarPath = path.join(
        getPlaceholderImagesRoot(),
        "artisans-and-managers",
        person.avatarFile
      )
      const body = await readFile(avatarPath)
      const storageKey = `${AVATAR_PREFIX}/${person.email}/${person.avatarFile}`

      await putObjectBytes({
        storageKey,
        body,
        contentType: "image/jpeg",
      })

      await prisma.user.update({
        where: { id: user.id },
        data: { image: storageKey },
      })
    }

    emailToUserId.set(person.email, user.id)
  }

  console.log(
    `Personnel seed: ${MINING_DEMO_PERSONNEL.length} users (${MINING_DEMO_MANAGERS.length} managers, ${MINING_DEMO_ARTISANS.length} artisans).`
  )

  return emailToUserId
}

export async function syncMiningDemoPasswords(): Promise<void> {
  for (const person of MINING_DEMO_PERSONNEL) {
    const user = await prisma.user.findUnique({
      where: { email: person.email },
    })

    if (!user) {
      console.log(`Skip password sync — user not found: ${person.email}`)
      continue
    }

    const hashedPassword = await hashPassword(person.password)
    const credentialAccount = await prisma.account.findFirst({
      where: {
        userId: user.id,
        providerId: CREDENTIAL_PROVIDER_ID,
      },
    })

    if (credentialAccount) {
      await prisma.account.update({
        where: { id: credentialAccount.id },
        data: { password: hashedPassword },
      })
    } else {
      await prisma.account.create({
        data: {
          userId: user.id,
          accountId: user.id,
          providerId: CREDENTIAL_PROVIDER_ID,
          password: hashedPassword,
        },
      })
    }

    console.log(`Synced password: ${person.email}`)
  }
}

export function getPersonnelByEmail(
  email: string
): MiningDemoPersonnelFixture | undefined {
  return MINING_DEMO_PERSONNEL.find((person) => person.email === email)
}

export async function ensureArtisanSectionAssignment(input: {
  userId: string
  siteId: string
  sectionId: string
}): Promise<void> {
  const scopeKey = buildAssignmentScopeKey({
    userId: input.userId,
    siteId: input.siteId,
    sectionId: input.sectionId,
  })

  await prisma.userSiteAssignment.upsert({
    where: { scopeKey },
    create: {
      scopeKey,
      userId: input.userId,
      siteId: input.siteId,
      sectionId: input.sectionId,
    },
    update: {},
  })
}

export async function ensureManagerSiteAssignment(input: {
  userId: string
  siteId: string
}): Promise<void> {
  const scopeKey = buildAssignmentScopeKey({
    userId: input.userId,
    siteId: input.siteId,
  })

  await prisma.userSiteAssignment.upsert({
    where: { scopeKey },
    create: {
      scopeKey,
      userId: input.userId,
      siteId: input.siteId,
    },
    update: {},
  })
}

export async function ensureArtisanCellAssignment(input: {
  userId: string
  siteId: string
  sectionId: string
  cellId: string
}): Promise<void> {
  const scopeKey = buildAssignmentScopeKey({
    userId: input.userId,
    siteId: input.siteId,
    sectionId: input.sectionId,
    cellId: input.cellId,
  })

  await prisma.userSiteAssignment.upsert({
    where: { scopeKey },
    create: {
      scopeKey,
      userId: input.userId,
      siteId: input.siteId,
      sectionId: input.sectionId,
      cellId: input.cellId,
    },
    update: {},
  })
}
