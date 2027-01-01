import { prisma } from "@repo/database"

export async function ensureOrgAiSetting(
  organizationId: string,
  options: { aiEnabled?: boolean } = {}
): Promise<void> {
  const aiEnabled = options.aiEnabled ?? true

  await prisma.organizationAiSetting.upsert({
    where: { organizationId },
    create: {
      organizationId,
      aiEnabled,
      vectorizationStatus: "IDLE",
    },
    update: {
      aiEnabled,
    },
  })
}
