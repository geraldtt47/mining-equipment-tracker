import { describe, expect, test } from "vitest"

import { PDF_LOGO_MAX_WIDTH_PT, scaleLogoDimensions } from "./pdf-logo"

describe("scaleLogoDimensions", () => {
  test("preserves aspect ratio with max width", () => {
    expect(scaleLogoDimensions(400, 120, PDF_LOGO_MAX_WIDTH_PT)).toEqual({
      widthPt: 120,
      heightPt: 36,
    })
  })

  test("scales down wide logos to the max width", () => {
    expect(scaleLogoDimensions(800, 240, PDF_LOGO_MAX_WIDTH_PT)).toEqual({
      widthPt: 120,
      heightPt: 36,
    })
  })
})
