import { ChevronsUpDown, LogOut } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { Avatar, AvatarFallback, AvatarImage } from "@repo/ui/components/avatar"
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
import { toast } from "@/lib/toast.ts"
import { authClient } from "@/lib/auth-client.ts"
import {
  clearStoredPowerSyncUserId,
  setPowerSyncUploadActor,
} from "@/lib/powersync/upload-actor.ts"
import { useStorageObjectUrl } from "@/hooks/use-storage-object-url.ts"

function getInitials(
  name: string | undefined,
  email: string | undefined
): string {
  const source = name?.trim() || email || "?"
  const parts = source.split(/\s+/).filter(Boolean)

  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase()
  }

  return source.slice(0, 2).toUpperCase()
}

export function NavUser() {
  const navigate = useNavigate()
  const { isMobile } = useSidebar()
  const { data: session } = authClient.useSession()
  const userName = session?.user.name ?? "Signed in"
  const userEmail = session?.user.email ?? ""
  const userImage =
    typeof session?.user === "object" &&
    session?.user &&
    "image" in session.user
      ? (session.user.image as string | null | undefined)
      : null
  const presignedUserImage = useStorageObjectUrl(userImage)

  async function handleSignOut() {
    const { error } = await authClient.signOut()

    setPowerSyncUploadActor(null)
    clearStoredPowerSyncUserId()

    if (error) {
      toast.error(error.message ?? "Could not sign out. Try again.")
    } else {
      toast.success("Signed out.")
    }

    navigate("/login", { replace: true })
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <Avatar className="size-8 rounded-lg">
                {presignedUserImage ? (
                  <AvatarImage alt="" src={presignedUserImage} />
                ) : null}
                <AvatarFallback className="rounded-lg">
                  {getInitials(session?.user.name, session?.user.email)}
                </AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">{userName}</span>
                <span className="truncate text-xs">{userEmail}</span>
              </div>
              <ChevronsUpDown className="ml-auto size-4" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                <Avatar className="size-8 rounded-lg">
                  <AvatarFallback className="rounded-lg">
                    {getInitials(session?.user.name, session?.user.email)}
                  </AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">{userName}</span>
                  <span className="truncate text-xs">{userEmail}</span>
                </div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => {
                void handleSignOut()
              }}
            >
              <LogOut className="size-4" />
              Sign Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
