import { useState } from "react"
import { useNavigate, useLocation } from "react-router-dom"
import { ChevronsUpDown, Factory, Plus } from "lucide-react"

import { useLocalSites } from "@/hooks/use-local-hierarchy.ts"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@repo/ui/components/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@repo/ui/components/sidebar"
import { SiteCrudDialogs } from "@/components/sites/site-crud-dialogs.tsx"
import { useSiteCrudDialogs } from "@/hooks/use-site-crud-dialogs.ts"
import { useActiveSiteId } from "@/lib/analytics/use-active-site-id.ts"
import {
  getSessionAppRole,
  getSessionCanCreateSites,
} from "@/lib/session-app-role.ts"
import { setStoredSiteId } from "@/lib/selected-site.ts"
import { authClient } from "@/lib/auth-client.ts"
import { canCreateSite } from "@repo/domain-users/services"

export function SiteSwitcher() {
  const { isMobile } = useSidebar()
  const navigate = useNavigate()
  const location = useLocation()
  const activeSiteId = useActiveSiteId()
  const { data: session } = authClient.useSession()
  const appRole = getSessionAppRole(session?.user)
  const canAddSite = canCreateSite(
    appRole,
    getSessionCanCreateSites(session?.user)
  )
  const canOpenHierarchy = appRole === "ADMIN" || appRole === "MANAGER"
  const { sites, isPending } = useLocalSites()
  const siteCrud = useSiteCrudDialogs()

  const [isDropdownOpen, setIsDropdownOpen] = useState(false)

  const activeSites = sites.filter((site) => !site.archivedAt)

  const activeSite =
    activeSites.find((site) => site.id === activeSiteId) ??
    activeSites[0] ??
    null

  function handleSelectSite(siteId: string) {
    setStoredSiteId(siteId)
    setIsDropdownOpen(false)

    if (canOpenHierarchy && location.pathname.startsWith("/sites")) {
      navigate(`/sites/${siteId}`)
    }
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu open={isDropdownOpen} onOpenChange={setIsDropdownOpen}>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                <Factory className="size-4" />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">
                  {activeSite?.name ?? "ConMon"}
                </span>
                <span className="truncate text-xs">
                  {isPending
                    ? "…"
                    : activeSite
                      ? activeSite.slug
                      : "No Sites Yet"}
                </span>
              </div>
              <ChevronsUpDown className="ml-auto size-4" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
            align="start"
            side={isMobile ? "bottom" : "right"}
            sideOffset={4}
          >
            <DropdownMenuLabel className="text-xs text-muted-foreground">
              Mining Sites
            </DropdownMenuLabel>
            {activeSites.length === 0 ? (
              <DropdownMenuItem disabled>No Active Sites</DropdownMenuItem>
            ) : (
              activeSites.map((site) => (
                <DropdownMenuItem
                  key={site.id}
                  onSelect={() => {
                    handleSelectSite(site.id)
                  }}
                >
                  <Factory className="size-4 shrink-0" />
                  <span className="truncate">{site.name}</span>
                </DropdownMenuItem>
              ))
            )}

            {canAddSite ? (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => {
                    setIsDropdownOpen(false)
                    siteCrud.openAddDialog()
                  }}
                >
                  <Plus className="size-4" />
                  Add Mining Site
                </DropdownMenuItem>
              </>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>

        <SiteCrudDialogs {...siteCrud} />
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
