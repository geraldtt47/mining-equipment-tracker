import { Alert } from "react-native";

type ToastOptions = { title?: string; description?: string };

export function toast(message: string, options?: ToastOptions) {
  const body = options?.description ? `${message}\n${options.description}` : message;
  Alert.alert(options?.title ?? "Notice", body);
}

export function Toaster() {
  return null;
}

/** API parity with web `sonner` — use `toast()` for simple native alerts. */
export { toast as sonnerToast };
