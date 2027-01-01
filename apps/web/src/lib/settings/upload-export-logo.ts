import {
  EXPORT_LOGO_CONTENT_TYPES,
  EXPORT_LOGO_MAX_BYTES,
} from "@repo/domain-users/schemas"
import type { ExportLogoContentType } from "@repo/domain-users/schemas"
import { apiRequest } from "@repo/shared/http"

const ACCEPTED_EXPORT_LOGO_TYPES = new Set<string>(EXPORT_LOGO_CONTENT_TYPES)

export function isAcceptedExportLogoType(
  contentType: string
): contentType is ExportLogoContentType {
  return ACCEPTED_EXPORT_LOGO_TYPES.has(contentType)
}

export function validateExportLogoFile(file: File): string | null {
  if (!isAcceptedExportLogoType(file.type)) {
    return "Use PNG, JPEG, WebP, or SVG."
  }

  if (file.size > EXPORT_LOGO_MAX_BYTES) {
    return "Logo must be 2 MB or smaller."
  }

  return null
}

export async function uploadExportLogoFile(file: File): Promise<string> {
  const validationError = validateExportLogoFile(file)
  if (validationError) {
    throw new Error(validationError)
  }

  const presign = await apiRequest<{ uploadUrl: string; storageKey: string }>(
    "/api/settings/export-logo/presign",
    {
      method: "POST",
      body: { contentType: file.type },
    }
  )

  const uploadResponse = await fetch(presign.uploadUrl, {
    method: "PUT",
    body: file,
    headers: {
      "Content-Type": file.type,
    },
  })

  if (!uploadResponse.ok) {
    throw new Error("Logo upload failed. Try again.")
  }

  return presign.storageKey
}
