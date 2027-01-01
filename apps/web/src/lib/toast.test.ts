import { describe, expect, test, vi } from "vitest"

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(() => "toast-id"), {
    success: vi.fn(() => "success-id"),
    error: vi.fn(() => "error-id"),
    message: vi.fn(() => "message-id"),
  }),
}))

describe("toast facade", () => {
  test("delegates callable, success, error, and message to sonner", async () => {
    const { toast: sonnerToast } = await import("sonner")
    const { toast } = await import("./toast.ts")

    toast("Update available", {
      description: "A new version is ready.",
      action: { label: "Reload", onClick: () => undefined },
      duration: Number.POSITIVE_INFINITY,
    })
    expect(sonnerToast).toHaveBeenCalledWith("Update available", {
      description: "A new version is ready.",
      action: { label: "Reload", onClick: expect.any(Function) },
      duration: Number.POSITIVE_INFINITY,
    })

    toast.success("Saved.", { description: "Changes applied." })
    expect(sonnerToast.success).toHaveBeenCalledWith("Saved.", {
      description: "Changes applied.",
    })

    toast.error("Something went wrong")
    expect(sonnerToast.error).toHaveBeenCalledWith("Something went wrong")

    toast.message("Queued for sync")
    expect(sonnerToast.message).toHaveBeenCalledWith("Queued for sync")
  })
})
