import { resolveMinioConnectionSettings } from "./minio-config"
import { parseImageStorageKey } from "@repo/domain-inspections/services"

export { parseImageStorageKey as parseStorageKeyFromImageField }

export function buildMinioPublicUrl(storageKey: string): string {
  const publicBase = process.env.MINIO_PUBLIC_BASE_URL?.replace(/\/$/, "")
  if (publicBase) {
    return `${publicBase}/${storageKey}`
  }

  const { endpointUrl, bucketName } = resolveMinioConnectionSettings()

  return `${endpointUrl}/${bucketName}/${storageKey}`
}
