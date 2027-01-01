import { afterEach, describe, expect, test, vi } from "vitest"

import { compressImageToWebp } from "./compress-image.ts"

function createMockImageBitmap(width: number, height: number): ImageBitmap {
  return {
    width,
    height,
    close: vi.fn(),
  } as ImageBitmap
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe("compressImageToWebp", () => {
  test("returns jpeg blob when webp encoding is unavailable", async () => {
    const jpegBlob = new Blob(["jpeg"], { type: "image/jpeg" })
    const originalCreateImageBitmap = globalThis.createImageBitmap

    globalThis.createImageBitmap = vi.fn(async () =>
      createMockImageBitmap(1200, 900),
    ) as unknown as typeof createImageBitmap

    const canvasPrototype = HTMLCanvasElement.prototype
    const getContext = vi
      .spyOn(canvasPrototype, "getContext")
      .mockReturnValue({
        drawImage: vi.fn(),
      } as unknown as CanvasRenderingContext2D)

    const toBlob = vi
      .spyOn(canvasPrototype, "toBlob")
      .mockImplementation(function mockToBlob(
        this: HTMLCanvasElement,
        callback: BlobCallback,
        type?: string
      ) {
        if (type === "image/webp") {
          callback(null)
          return
        }
        callback(jpegBlob)
      })

    const file = new File(["pixels"], "damage.png", { type: "image/png" })
    const result = await compressImageToWebp(file)

    expect(result).toBe(jpegBlob)
    expect(toBlob).toHaveBeenCalled()
    getContext.mockRestore()
    toBlob.mockRestore()
    globalThis.createImageBitmap = originalCreateImageBitmap
  })

  test("returns the last blob when size stays above target", async () => {
    const largeBlob = new Blob(["x".repeat(300_000)], { type: "image/webp" })
    const originalCreateImageBitmap = globalThis.createImageBitmap

    globalThis.createImageBitmap = vi.fn(async () =>
      createMockImageBitmap(4000, 3000),
    ) as unknown as typeof createImageBitmap

    const canvasPrototype = HTMLCanvasElement.prototype
    vi.spyOn(canvasPrototype, "getContext").mockReturnValue({
      drawImage: vi.fn(),
    } as unknown as CanvasRenderingContext2D)

    vi.spyOn(canvasPrototype, "toBlob").mockImplementation((callback, type) => {
      if (type === "image/webp") {
        callback(largeBlob)
      } else {
        callback(null)
      }
    })

    const file = new File(["pixels"], "damage.png", { type: "image/png" })
    const result = await compressImageToWebp(file)

    expect(result).toBe(largeBlob)
    globalThis.createImageBitmap = originalCreateImageBitmap
  })
})
