import type { AppRole } from "@repo/shared/schemas/roles"

export type SidebarNavItem = {
  title: string
  href: string
}

export type SidebarNavGroup = {
  id: string
  label: string
  items: SidebarNavItem[]
}

export type SidebarNavOptions = {
  aiEnabled?: boolean
}

const OPERATIONS_MINING_SITES_ITEM: SidebarNavItem = {
  title: "Mining Sites",
  href: "/operations/mining-sites",
}

const MINING_SITES_SETUP_ITEM: SidebarNavItem = {
  title: "Mining Sites Setup",
  href: "/admin/mining-sites",
}

const AI_ANALYSIS_ITEM: SidebarNavItem = {
  title: "AI Analysis",
  href: "/manager/ai",
}

function withAiAnalysis(
  items: SidebarNavItem[],
  aiEnabled: boolean
): SidebarNavItem[] {
  if (!aiEnabled) {
    return items
  }

  return [...items, AI_ANALYSIS_ITEM]
}

const adminNavGroup: SidebarNavGroup = {
  id: "admin",
  label: "Platform Administration",
  items: [
    { title: "Platform Overview", href: "/admin/overview" },
    MINING_SITES_SETUP_ITEM,
    { title: "Users & Access", href: "/admin/users" },
    { title: "AI Settings", href: "/admin/ai" },
    { title: "Notifications", href: "/admin/notifications" },
    { title: "Audit Logs", href: "/admin/audit" },
    { title: "System Settings", href: "/admin/settings" },
  ],
}

const managerPlatformAdminNavGroup: SidebarNavGroup = {
  id: "admin",
  label: "Platform Administration",
  items: [
    MINING_SITES_SETUP_ITEM,
    { title: "Users & Access", href: "/admin/users" },
    { title: "Audit Logs", href: "/admin/audit" },
  ],
}

function buildManagerNavGroup(aiEnabled: boolean): SidebarNavGroup {
  return {
    id: "manager",
    label: "Site Operations",
    items: withAiAnalysis(
      [
        { title: "Site Dashboard", href: "/manager/dashboard" },
        { title: "Shift Assignments", href: "/manager/assignments" },
        OPERATIONS_MINING_SITES_ITEM,
        { title: "Flotation Circuits", href: "/sites" },
        { title: "Damage Review", href: "/manager/damage-review" },
        { title: "Reports & Exports", href: "/manager/reports" },
      ],
      aiEnabled
    ),
  }
}

const artisanNavGroup: SidebarNavGroup = {
  id: "artisan",
  label: "Field Work",
  items: [
    { title: "Shift Assignments", href: "/artisan/assignments" },
    { title: "Offline Sync", href: "/artisan/sync" },
    { title: "Inspection History", href: "/artisan/history" },
  ],
}

export function getSidebarNavGroups(
  appRole: AppRole | null | undefined,
  options: SidebarNavOptions = {}
): SidebarNavGroup[] {
  const aiEnabled = options.aiEnabled ?? false
  const managerNavGroup = buildManagerNavGroup(aiEnabled)

  if (appRole === "ADMIN") {
    const adminFieldWorkGroup: SidebarNavGroup = {
      ...artisanNavGroup,
      items: artisanNavGroup.items.filter(
        (item) => item.href !== "/artisan/assignments"
      ),
    }

    return [managerNavGroup, adminFieldWorkGroup, adminNavGroup]
  }

  if (appRole === "MANAGER") {
    return [managerNavGroup, managerPlatformAdminNavGroup]
  }

  if (appRole === "ARTISAN") {
    return [artisanNavGroup]
  }

  return []
}
