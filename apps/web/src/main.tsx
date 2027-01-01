import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "@repo/ui/globals.css"

import { App } from "./App.tsx"
import { AppToaster } from "@/components/app-toaster.tsx"
import { ThemeProvider } from "@/components/theme-provider.tsx"
import { QueryProvider } from "@/lib/query-provider.tsx"
import "@/lib/pwa/install-prompt-capture.ts"
import { registerConmonServiceWorker } from "@/lib/pwa/register-service-worker.ts"
import { createHeadlessConfig, setHeadlessConfig } from "@repo/shared/config"
registerConmonServiceWorker()

const apiBaseUrl = import.meta.env.DEV
  ? ""
  : ((import.meta.env.VITE_API_URL as string | undefined) ?? "")

setHeadlessConfig(createHeadlessConfig(apiBaseUrl))

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryProvider>
      <ThemeProvider defaultTheme="light">
        <App />
        <AppToaster />
      </ThemeProvider>
    </QueryProvider>
  </StrictMode>
)
