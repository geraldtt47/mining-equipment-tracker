import { resolvePhotoDataUrlFromViewUrl } from "@/lib/inspections/export-inspection-pdf.ts"

export async function resolveExportLogoDataUrl(
  exportLogoStorageKey: string | null | undefined,
  fetchViewUrl: (storageKey: string) => Promise<string>
): Promise<string | null> {
  if (!exportLogoStorageKey) {
    return null
  }

  try {
    const viewUrl = await fetchViewUrl(exportLogoStorageKey)
    return await resolvePhotoDataUrlFromViewUrl(viewUrl)
  } catch {
    return null
  }
}
