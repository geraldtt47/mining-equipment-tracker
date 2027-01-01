import { randomUUID } from "node:crypto"
import sharp from "sharp"

import { prisma } from "../lib/db"
import { getObjectBytes, putObjectBytes } from "../lib/minio"

export async function processInspectionImage(payload: { photoId: string }): Promise<void> {
  const photo = await prisma.inspectionPhoto.findUnique({
    where: { id: payload.photoId },
  })

  if (!photo) {
    return
  }

  const sourceBytes = await getObjectBytes(photo.storageKey)
  const thumbnailBytes = await sharp(sourceBytes)
    .resize({ width: 200, height: 200, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 70 })
    .toBuffer()

  const slashIndex = photo.storageKey.lastIndexOf("/")
  const directory = slashIndex >= 0 ? photo.storageKey.slice(0, slashIndex) : photo.storageKey
  const thumbnailKey = `${directory}/thumb-${randomUUID()}.webp`

  await putObjectBytes({
    storageKey: thumbnailKey,
    body: thumbnailBytes,
    contentType: "image/webp",
  })

  await prisma.inspectionPhoto.update({
    where: { id: photo.id },
    data: { thumbnailKey },
  })
}
