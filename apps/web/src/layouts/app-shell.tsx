import type { CSSProperties } from "react"
import { Outlet } from "react-router-dom"
import { Separator } from "@repo/ui/components/separator"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@repo/ui/components/sidebar"
import { TooltipProvider } from "@repo/ui/components/tooltip"
import { AppSidebar } from "@/components/app-sidebar.tsx"
import { PwaInstallBanner } from "@/components/pwa/pwa-install-banner.tsx"
import { SyncStatusBadge } from "@/components/sync/sync-status-badge.tsx"
import { ThemeToggle } from "@/components/theme-toggle.tsx"
import { authClient } from "@/lib/auth-client.ts"
import { getSessionAppRole } from "@/lib/session-app-role.ts"

const shellHeaderStyle = {
  "--shell-header-height": "3.5rem",
} as CSSProperties

export function AppShell() {
  const { data: session } = authClient.useSession()
  const appRole = getSessionAppRole(session?.user)
  const showInstallBanner = appRole === "ARTISAN"

  return (
    <TooltipProvider>
      <SidebarProvider style={shellHeaderStyle}>
        <AppSidebar />
        <SidebarInset className="flex flex-col">
          <header className="flex h-(--shell-header-height) shrink-0 items-center gap-2 px-4 md:px-6">
            <SidebarTrigger className="min-h-11 min-w-11" />
            <div className="ml-auto flex items-center gap-2">
              <SyncStatusBadge />
              <ThemeToggle />
            </div>
          </header>
          <Separator />
          <div className="flex flex-1 flex-col gap-4 px-4 pb-4 pt-4 md:px-6 md:pb-6">
            {showInstallBanner ? <PwaInstallBanner /> : null}
            <Outlet />
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}
