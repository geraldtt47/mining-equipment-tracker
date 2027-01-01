import { toast as sonnerToast } from "sonner"

export interface ToastOptions {
  description?: string
  duration?: number
  action?: {
    label: string
    onClick: () => void
  }
}

function toastCallable(message: string, options?: ToastOptions): string | number {
  return sonnerToast(message, options)
}

export const toast = Object.assign(toastCallable, {
  success(message: string, options?: ToastOptions): string | number {
    return sonnerToast.success(message, options)
  },

  error(message: string): string | number {
    return sonnerToast.error(message)
  },

  message(message: string): string | number {
    return sonnerToast.message(message)
  },
})
