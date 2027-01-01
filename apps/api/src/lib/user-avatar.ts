import { readdir, readFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { prisma } from "./db"
import { putObjectBytes } from "./minio"
import { AppRole } from "@repo/shared/schemas/roles"

const AVATAR_PREFIX = "avatars"
const AVATAR_POOL_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../../placeholder-images/artisans-and-managers"
)

let cachedAvatarFiles: string[] | null = null

async function getAvatarPoolFiles(): Promise<string[]> {
  if (cachedAvatarFiles) {
    return cachedAvatarFiles
  }

  const entries = await readdir(AVATAR_POOL_DIR)
  cachedAvatarFiles = entries
    .filter((entry) => /\.(jpg|jpeg|png|webp)$/i.test(entry))
    .sort()

  return cachedAvatarFiles
}

function pickAvatarFileForEmail(email: string, avatarFiles: string[]): string {
  let hash = 0

  for (let index = 0; index < email.length; index += 1) {
    hash = (hash * 31 + email.charCodeAt(index)) >>> 0
  }

  const selectedIndex = hash % avatarFiles.length
  return avatarFiles[selectedIndex] ?? avatarFiles[0] ?? "man-1.jpg"
}

export async function assignUserAvatarFromPool(input: {
  userId: string
  email: string
  appRole: AppRole
}): Promise<string | null> {
  if (input.appRole === "ADMIN") {
    return null
  }

  const existingUser = await prisma.user.findUnique({
    where: { id: input.userId },
    select: { image: true },
  })

  if (existingUser?.image) {
    return existingUser.image
  }

  const avatarFiles = await getAvatarPoolFiles()

  if (avatarFiles.length === 0) {
    return null
  }

  const avatarFile = pickAvatarFileForEmail(input.email, avatarFiles)
  const avatarPath = path.join(AVATAR_POOL_DIR, avatarFile)
  const body = await readFile(avatarPath)
  const storageKey = `${AVATAR_PREFIX}/${input.userId}/${avatarFile}`

  await putObjectBytes({
    storageKey,
    body,
    contentType: avatarFile.endsWith(".png") ? "image/png" : "image/jpeg",
  })

  const imageUrl = storageKey

  await prisma.user.update({
    where: { id: input.userId },
    data: { image: imageUrl },
  })

  return imageUrl
}
