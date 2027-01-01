import { Link, useLocation, useParams } from "react-router-dom"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
} from "@repo/ui/components/sidebar"
import { NavUser } from "@/components/nav-user.tsx"
import { SiteSwitcher } from "@/components/site-switcher.tsx"
import { getSessionAppRole } from "@/lib/session-app-role.ts"
import { getSidebarNavIcon } from "@/lib/sidebar-nav-icons.ts"
import { getStoredSiteId } from "@/lib/selected-site.ts"
import { authClient } from "@/lib/auth-client.ts"
import { useAiSettingsQuery } from "@repo/domain-ai-analysis/api"
import { isVectorizationBusy } from "@repo/domain-ai-analysis/services"
import { getSidebarNavGroups } from "@repo/domain-users/services"

function resolveNavItemHref(
  title: string,
  defaultHref: string,
  siteId: string | null
) {
  if (title === "Flotation Circuits" && siteId) {
    return `/sites/${siteId}`
  }

  return defaultHref
}

function isNavItemActive(title: string, href: string, pathname: string) {
  if (title === "Flotation Circuits") {
    return /^\/sites\/[^/]+/.test(pathname)
  }

  if (title === "Mining Sites") {
    return pathname === href || pathname.startsWith(`${href}/`)
  }

  return pathname === href
}

export function AppSidebar() {
  const location = useLocation()
  const { siteId: routeSiteId } = useParams()
  const { data: session } = authClient.useSession()
  const appRole = getSessionAppRole(session?.user)
  const canReadAiSettings = appRole === "ADMIN" || appRole === "MANAGER"
  const { data: aiSettingsPayload } = useAiSettingsQuery({
    pollWhileBusy: true,
    enabled: canReadAiSettings,
  })
  const settings = aiSettingsPayload?.settings
  const navGroups = getSidebarNavGroups(appRole, {
    aiEnabled: settings?.aiEnabled ?? false,
  })
  const vectorizationBusy = settings
    ? isVectorizationBusy(settings.vectorizationStatus)
    : false
  const resolvedSiteId = routeSiteId ?? getStoredSiteId()

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-(--shell-header-height) shrink-0 justify-center gap-0 px-2 py-0">
        <SiteSwitcher />
      </SidebarHeader>
      <SidebarSeparator className="mx-0 w-full" />
      <SidebarContent>
        {navGroups.map((navGroup) => (
          <SidebarGroup key={navGroup.id}>
            <SidebarGroupLabel>{navGroup.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {navGroup.items.map((navItem) => {
                  const NavIcon = getSidebarNavIcon(navItem.title)
                  const href = resolveNavItemHref(
                    navItem.title,
                    navItem.href,
                    resolvedSiteId
                  )
                  const showVectorizeBadge =
                    navItem.title === "AI Analysis" && vectorizationBusy

                  return (
                    <SidebarMenuItem
                      key={`${navGroup.id}-${navItem.href}-${navItem.title}`}
                    >
                      <SidebarMenuButton
                        asChild
                        isActive={isNavItemActive(
                          navItem.title,
                          navItem.href,
                          location.pathname
                        )}
                        tooltip={navItem.title}
                      >
                        <Link to={href}>
                          <NavIcon aria-hidden />
                          <span>{navItem.title}</span>
                        </Link>
                      </SidebarMenuButton>
                      {showVectorizeBadge ? (
                        <SidebarMenuBadge className="bg-primary text-primary-foreground">
                          …
                        </SidebarMenuBadge>
                      ) : null}
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarSeparator className="mx-0 w-full" />
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
