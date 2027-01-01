import { useEffect, useState } from "react"
import { Toaster } from "@repo/ui/components/sonner"
import { useTheme } from "@/components/theme-provider.tsx"

type ResolvedTheme = "light" | "dark"

function resolveTheme(theme: "light" | "dark" | "system"): ResolvedTheme {
  if (theme !== "system") {
    return theme
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light"
}

export function AppToaster() {
  const { theme } = useTheme()
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(() =>
    resolveTheme(theme)
  )

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setResolvedTheme(resolveTheme(theme))
    }, 0)

    if (theme !== "system") {
      return () => {
        window.clearTimeout(timeoutId)
      }
    }

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)")
    const handleChange = () => {
      setResolvedTheme(resolveTheme("system"))
    }

    mediaQuery.addEventListener("change", handleChange)

    return () => {
      window.clearTimeout(timeoutId)
      mediaQuery.removeEventListener("change", handleChange)
    }
  }, [theme])

  return <Toaster theme={resolvedTheme} position="top-center" richColors />
}
