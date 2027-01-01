import { prisma } from "./db"

export async function revokeUserSessions(userId: string): Promise<void> {
  await prisma.session.deleteMany({ where: { userId } })
}

export async function banUserAccess(input: {
  userId: string
  banReason: string
}): Promise<void> {
  const { userId, banReason } = input

  await prisma.user.update({
    where: { id: userId },
    data: {
      banned: true,
      banReason,
      banExpires: null,
    },
  })
  await revokeUserSessions(userId)
}

export async function unbanUserAccess(userId: string): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: {
      banned: false,
      banReason: null,
      banExpires: null,
    },
  })
}

export async function archiveUser(userId: string): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: { archivedAt: new Date() },
  })
  await banUserAccess({
    userId,
    banReason: "Account archived",
  })
}

export async function restoreArchivedUser(userId: string): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: { archivedAt: null },
  })
  await unbanUserAccess(userId)
}
