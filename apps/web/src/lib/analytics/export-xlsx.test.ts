import { describe, expect, test } from "vitest"

import {
  dataUrlToExcelImageBase64,
  getScoreExcelFillArgb,
  getScoreExcelFontArgb,
  parseScoreCellValue,
  rgbToExcelArgb,
} from "./export-xlsx.ts"

describe("export-xlsx helpers", () => {
  test("rgbToExcelArgb prefixes alpha channel", () => {
    expect(rgbToExcelArgb([220, 38, 38])).toBe("FFDC2626")
    expect(rgbToExcelArgb([22, 163, 74])).toBe("FF16A34A")
  })

  test("dataUrlToExcelImageBase64 extracts base64 payload", () => {
    expect(
      dataUrlToExcelImageBase64("data:image/png;base64,abc123")
    ).toEqual({ base64: "abc123", extension: "png" })
    expect(
      dataUrlToExcelImageBase64("data:image/jpeg;base64,xyz")
    ).toEqual({ base64: "xyz", extension: "jpeg" })
    expect(dataUrlToExcelImageBase64("not-a-data-url")).toBeNull()
  })

  test("parseScoreCellValue returns null for empty or invalid values", () => {
    expect(parseScoreCellValue("")).toBeNull()
    expect(parseScoreCellValue("   ")).toBeNull()
    expect(parseScoreCellValue("n/a")).toBeNull()
    expect(parseScoreCellValue("4")).toBe(4)
  })

  test("getScoreExcelFillArgb maps scores to legend colors", () => {
    expect(getScoreExcelFillArgb(1)).toBe("FFDC2626")
    expect(getScoreExcelFillArgb(4)).toBe("FF16A34A")
    expect(getScoreExcelFillArgb(null)).toBe("FFE2E8F0")
  })

  test("getScoreExcelFontArgb uses black text for scored cells", () => {
    expect(getScoreExcelFontArgb(1)).toBe("FF000000")
    expect(getScoreExcelFontArgb(null)).toBe("FF64748B")
  })
})
