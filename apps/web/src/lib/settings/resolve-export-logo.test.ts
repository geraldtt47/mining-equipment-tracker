import { describe, expect, test, vi } from "vitest"

import { resolveExportLogoDataUrl } from "./resolve-export-logo.ts"

vi.mock("@/lib/inspections/export-inspection-pdf.ts", () => ({
  resolvePhotoDataUrlFromViewUrl: vi.fn(async (viewUrl: string) => `data:image/png;base64,${viewUrl}`),
}))

describe("resolveExportLogoDataUrl", () => {
  test("returns null when no storage key is configured", async () => {
    const result = await resolveExportLogoDataUrl(null, vi.fn())
    expect(result).toBeNull()
  })

  test("returns data URL when view URL resolves", async () => {
    const fetchViewUrl = vi.fn(async () => "https://example.com/logo.png")

    const result = await resolveExportLogoDataUrl("exports/org/logo.png", fetchViewUrl)

    expect(fetchViewUrl).toHaveBeenCalledWith("exports/org/logo.png")
    expect(result).toBe("data:image/png;base64,https://example.com/logo.png")
  })

  test("returns null when view URL fetch fails", async () => {
    const fetchViewUrl = vi.fn(async () => {
      throw new Error("not found")
    })

    const result = await resolveExportLogoDataUrl("exports/org/logo.png", fetchViewUrl)

    expect(result).toBeNull()
  })
})
