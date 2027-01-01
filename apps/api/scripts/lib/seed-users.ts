import type { Auth } from "@repo/auth"
import { prisma } from "@repo/database"

import { hashPassword } from "better-auth/crypto"

import { demoUserConfigs, seedConfig, type SeedUserConfig } from "./seed-config"
import { ensureOrgAiSetting } from "./seed-ai-settings"
import type { MiningDemoPersonnelFixture } from "../fixtures/mining-demo.fixture"
import { assignUserAvatarFromPool } from "../../src/lib/user-avatar"
import { serializeOrganizationMetadata } from "@repo/domain-users/services"

const CREDENTIAL_PROVIDER_ID = "credential"

const defaultOrganizationMetadata = serializeOrganizationMetadata({
  timezone: "Africa/Johannesburg",
})

export async function ensureOrganization() {
  return prisma.organization.upsert({
    where: { slug: seedConfig.orgSlug },
    create: {
      name: seedConfig.orgName,
      slug: seedConfig.orgSlug,
      metadata: defaultOrganizationMetadata,
    },
    update: {
      name: seedConfig.orgName,
      metadata: defaultOrganizationMetadata,
    },
  })
}

async function syncUserPassword(
  userId: string,
  password: string
): Promise<void> {
  const hashedPassword = await hashPassword(password)
  const credentialAccount = await prisma.account.findFirst({
    where: {
      userId,
      providerId: CREDENTIAL_PROVIDER_ID,
    },
  })

  if (credentialAccount) {
    await prisma.account.update({
      where: { id: credentialAccount.id },
      data: { password: hashedPassword },
    })
    return
  }

  await prisma.account.create({
    data: {
      userId,
      accountId: userId,
      providerId: CREDENTIAL_PROVIDER_ID,
      password: hashedPassword,
    },
  })
}

export async function ensureUser(
  auth: Auth,
  userConfig: SeedUserConfig | MiningDemoPersonnelFixture,
  organizationId: string,
  options: { syncPassword?: boolean } = {}
): Promise<void> {
  const existingUser = await prisma.user.findUnique({
    where: { email: userConfig.email },
  })

  if (!existingUser) {
    const signUpResult = await auth.api.signUpEmail({
      body: {
        email: userConfig.email,
        password: userConfig.password,
        name: userConfig.name,
      },
    })

    if (!signUpResult?.user?.id) {
      throw new Error(`Failed to create user ${userConfig.email}`)
    }

    await prisma.user.update({
      where: { id: signUpResult.user.id },
      data: {
        appRole: userConfig.appRole,
        role: userConfig.authRole,
        emailVerified: true,
      },
    })
  } else {
    await prisma.user.update({
      where: { id: existingUser.id },
      data: {
        appRole: userConfig.appRole,
        role: userConfig.authRole,
        name: userConfig.name,
      },
    })

    if (options.syncPassword) {
      await syncUserPassword(existingUser.id, userConfig.password)
      console.log(`Synced password: ${userConfig.email}`)
    }
  }

  const user = await prisma.user.findUniqueOrThrow({
    where: { email: userConfig.email },
  })

  await prisma.member.upsert({
    where: {
      organizationId_userId: {
        organizationId,
        userId: user.id,
      },
    },
    create: {
      organizationId,
      userId: user.id,
      role: userConfig.orgRole,
    },
    update: {
      role: userConfig.orgRole,
    },
  })

  if (userConfig.appRole === "MANAGER" || userConfig.appRole === "ARTISAN") {
    await assignUserAvatarFromPool({
      userId: user.id,
      email: user.email,
      appRole: userConfig.appRole,
    })
  }

  console.log(`Seeded user: ${userConfig.email} (${userConfig.appRole})`)
}

export async function syncDemoUserPasswords(): Promise<void> {
  for (const userConfig of demoUserConfigs) {
    const user = await prisma.user.findUnique({
      where: { email: userConfig.email },
    })

    if (!user) {
      console.log(`Skip password sync — user not found: ${userConfig.email}`)
      continue
    }

    await syncUserPassword(user.id, userConfig.password)
    console.log(`Synced password: ${userConfig.email}`)
  }
}

export type RunSeedOptions = {
  syncPasswords?: boolean
}

export async function runSeed(
  auth: Auth,
  options: RunSeedOptions = {}
): Promise<void> {
  const organization = await ensureOrganization()

  await ensureOrgAiSetting(organization.id, { aiEnabled: true })

  for (const userConfig of demoUserConfigs) {
    await ensureUser(auth, userConfig, organization.id, {
      syncPassword: options.syncPasswords ?? false,
    })
  }
}
