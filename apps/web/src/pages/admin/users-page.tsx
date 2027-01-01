import { useMemo, useState } from "react"
import { toast } from "@/lib/toast.ts"

import {
  RoleChangeConfirmDialog,
  type RoleChangeConfirmState,
} from "@/components/admin/role-change-confirm-dialog.tsx"
import { UserActionDialogs } from "@/components/admin/user-action-dialogs.tsx"
import { UserActionToolbar } from "@/components/admin/user-action-toolbar.tsx"
import { PresignedAvatar } from "@/components/presigned-avatar.tsx"
import { TablePageSkeleton } from "@/components/skeletons/table-page-skeleton.tsx"
import { Badge } from "@repo/ui/components/badge"
import { Button } from "@repo/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@repo/ui/components/dialog"
import { Field, FieldGroup, FieldLabel } from "@repo/ui/components/field"
import { Input } from "@repo/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select"
import { Switch } from "@repo/ui/components/switch"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table"
import { getSessionAppRole } from "@/lib/session-app-role.ts"
import { authClient } from "@/lib/auth-client.ts"
import { useUserActionDialogs } from "@/hooks/use-user-action-dialogs.ts"
import { usePatchUserMutation, useUsersQuery } from "@repo/domain-users/api"
import type { UsersListStatus } from "@repo/domain-users/schemas"
import { isPrivilegeEscalation } from "@repo/domain-users/services"
import { HeadlessApiError } from "@repo/shared/http"
import { appRoleSchema } from "@repo/shared/schemas/roles"
import type { AppRole } from "@repo/shared/schemas/roles"
const inviteRoles: AppRole[] = ["MANAGER", "ARTISAN"]
const roleFilterOptions = ["ALL", "ADMIN", "MANAGER", "ARTISAN"] as const
type RoleFilter = (typeof roleFilterOptions)[number]
const canCreateSitesFilterOptions = ["ALL", "YES", "NO"] as const
type CanCreateSitesFilter = (typeof canCreateSitesFilterOptions)[number]

const roleFilterLabels: Record<RoleFilter, string> = {
  ALL: "All Roles",
  ADMIN: "Admin",
  MANAGER: "Manager",
  ARTISAN: "Artisan",
}

const canCreateSitesFilterLabels: Record<CanCreateSitesFilter, string> = {
  ALL: "All",
  YES: "Yes",
  NO: "No",
}

const statusFilterOptions: UsersListStatus[] = ["active", "all", "archived"]

const statusFilterLabels: Record<UsersListStatus, string> = {
  active: "Active",
  all: "All",
  archived: "Archived",
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)

  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase()
  }

  return name.slice(0, 2).toUpperCase()
}

function matchesCanCreateSitesFilter(
  canCreateSites: boolean,
  filter: CanCreateSitesFilter
): boolean {
  if (filter === "ALL") {
    return true
  }

  if (filter === "YES") {
    return canCreateSites
  }

  return !canCreateSites
}

export function AdminUsersPage() {
  const { data: session } = authClient.useSession()
  const actorRole = getSessionAppRole(session?.user)
  const actorId = session?.user?.id ?? ""
  const isAdmin = actorRole === "ADMIN"
  const userActions = useUserActionDialogs()
  const [statusFilter, setStatusFilter] = useState<UsersListStatus>("active")
  const { data: users = [], isPending } = useUsersQuery({
    status: statusFilter,
  })
  const patchUserMutation = usePatchUserMutation()
  const [searchTerm, setSearchTerm] = useState("")
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("ALL")
  const [canCreateSitesFilter, setCanCreateSitesFilter] =
    useState<CanCreateSitesFilter>("ALL")
  const [isInviteOpen, setIsInviteOpen] = useState(false)
  const [inviteEmail, setInviteEmail] = useState("")
  const [inviteRole, setInviteRole] = useState<AppRole>("ARTISAN")
  const [isInviting, setIsInviting] = useState(false)
  const [pendingRoleChange, setPendingRoleChange] =
    useState<RoleChangeConfirmState | null>(null)

  const filteredUsers = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase()

    return users.filter((user) => {
      if (roleFilter !== "ALL" && user.appRole !== roleFilter) {
        return false
      }

      if (
        !matchesCanCreateSitesFilter(user.canCreateSites, canCreateSitesFilter)
      ) {
        return false
      }

      if (normalizedSearch.length === 0) {
        return true
      }

      const matchesName = user.name.toLowerCase().includes(normalizedSearch)
      const matchesEmail = user.email.toLowerCase().includes(normalizedSearch)
      return matchesName || matchesEmail
    })
  }, [canCreateSitesFilter, roleFilter, searchTerm, users])

  async function applyUserPatch(
    userId: string,
    values: { appRole?: AppRole; canCreateSites?: boolean }
  ) {
    try {
      await patchUserMutation.mutateAsync({ userId, values })
      toast.success("User updated.")
    } catch (error: unknown) {
      const message =
        error instanceof HeadlessApiError
          ? error.message
          : "Could not update user"
      toast.error(message)
    }
  }

  function requestRoleChange(input: RoleChangeConfirmState) {
    const isEscalation = isPrivilegeEscalation({
      currentRole: input.currentRole,
      nextRole: input.nextRole,
      currentCanCreateSites: input.currentCanCreateSites,
      nextCanCreateSites: input.nextCanCreateSites,
    })

    if (isEscalation) {
      setPendingRoleChange(input)
      return
    }

    void applyUserPatch(input.userId, {
      appRole: input.nextRole,
      ...(input.nextCanCreateSites !== undefined
        ? { canCreateSites: input.nextCanCreateSites }
        : {}),
    })
  }

  async function handleInvite() {
    setIsInviting(true)

    try {
      const result = await authClient.organization.inviteMember({
        email: inviteEmail,
        role: inviteRole === "MANAGER" ? "admin" : "member",
      })

      if (result.error) {
        toast.error(result.error.message ?? "Could not send invitation")
        return
      }

      toast.success("Invitation sent.")
      setIsInviteOpen(false)
      setInviteEmail("")
    } catch {
      toast.error("Could not send invitation")
    } finally {
      setIsInviting(false)
    }
  }

  if (isPending) {
    return (
      <div className="flex flex-col gap-4">
        <div className="space-y-2">
          <div className="h-8 w-48 animate-pulse rounded-md bg-muted" />
          <div className="h-4 w-96 max-w-full animate-pulse rounded-md bg-muted" />
        </div>
        <TablePageSkeleton columnCount={7} rowCount={6} />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-medium">Users & Access</h1>
          <p className="text-muted-foreground">
            {isAdmin
              ? "Invite people and assign ConMon roles. Site-create permission is Admin-only."
              : "View and manage artisans and managers on your assigned mining sites."}
          </p>
        </div>
        <Button
          className="min-h-11"
          onClick={() => {
            setIsInviteOpen(true)
          }}
        >
          Invite User
        </Button>
      </div>

      <div className="flex w-full flex-col gap-3 sm:flex-row">
        <Input
          aria-label="Search users"
          onChange={(event) => {
            setSearchTerm(event.target.value)
          }}
          placeholder="Search users"
          value={searchTerm}
        />
        <Select
          onValueChange={(value) => {
            if (roleFilterOptions.includes(value as RoleFilter)) {
              setRoleFilter(value as RoleFilter)
            }
          }}
          value={roleFilter}
        >
          <SelectTrigger aria-label="Filter by role" className="sm:w-56">
            <SelectValue placeholder="All Roles" />
          </SelectTrigger>
          <SelectContent>
            {roleFilterOptions.map((option) => (
              <SelectItem key={option} value={option}>
                {roleFilterLabels[option]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          onValueChange={(value) => {
            if (statusFilterOptions.includes(value as UsersListStatus)) {
              setStatusFilter(value as UsersListStatus)
            }
          }}
          value={statusFilter}
        >
          <SelectTrigger aria-label="Filter by status" className="sm:w-56">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            {statusFilterOptions.map((option) => (
              <SelectItem key={option} value={option}>
                {statusFilterLabels[option]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          onValueChange={(value) => {
            if (
              canCreateSitesFilterOptions.includes(
                value as CanCreateSitesFilter
              )
            ) {
              setCanCreateSitesFilter(value as CanCreateSitesFilter)
            }
          }}
          value={canCreateSitesFilter}
        >
          <SelectTrigger
            aria-label="Filter by can create sites"
            className="sm:w-56"
          >
            <SelectValue placeholder="Can Create Sites" />
          </SelectTrigger>
          <SelectContent>
            {canCreateSitesFilterOptions.map((option) => (
              <SelectItem key={option} value={option}>
                {canCreateSitesFilterLabels[option]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {filteredUsers.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No users match the current filters.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12" />
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Can Create Sites</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>
                    <PresignedAvatar
                      className="size-9"
                      fallback={getInitials(user.name)}
                      imageField={user.image}
                    />
                  </TableCell>
                  <TableCell>{user.name}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    <Select
                      onValueChange={(value) => {
                        const parsedRole = appRoleSchema.safeParse(value)
                        if (!parsedRole.success) {
                          return
                        }

                        requestRoleChange({
                          userId: user.id,
                          userName: user.name,
                          currentRole: user.appRole,
                          nextRole: parsedRole.data,
                          currentCanCreateSites: user.canCreateSites,
                        })
                      }}
                      value={user.appRole}
                    >
                      <SelectTrigger className="w-40">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {(isAdmin
                          ? (["ADMIN", "MANAGER", "ARTISAN"] as const)
                          : inviteRoles
                        ).map((role) => (
                          <SelectItem key={role} value={role}>
                            {role}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {user.archivedAt ? (
                        <Badge variant="secondary">Archived</Badge>
                      ) : null}
                      {user.accessRevoked && !user.archivedAt ? (
                        <Badge variant="destructive">Access revoked</Badge>
                      ) : null}
                      {!user.archivedAt && !user.accessRevoked ? (
                        <Badge
                          className="border-green-600/20 bg-green-500/10 text-green-700 dark:border-green-500/30 dark:bg-green-500/15 dark:text-green-400"
                          variant="outline"
                        >
                          Active
                        </Badge>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell>
                    {isAdmin && user.appRole === "MANAGER" ? (
                      <Switch
                        aria-label={`Allow ${user.name} to create sites`}
                        checked={user.canCreateSites}
                        onCheckedChange={(checked) => {
                          requestRoleChange({
                            userId: user.id,
                            userName: user.name,
                            currentRole: user.appRole,
                            nextRole: user.appRole,
                            currentCanCreateSites: user.canCreateSites,
                            nextCanCreateSites: checked,
                          })
                        }}
                      />
                    ) : user.canCreateSites ? (
                      "Yes"
                    ) : (
                      "No"
                    )}
                  </TableCell>
                  <TableCell>
                    <UserActionToolbar
                      actorId={actorId}
                      actorRole={actorRole}
                      user={user}
                      onArchive={userActions.openArchiveDialog}
                      onRestore={userActions.openRestoreDialog}
                      onRevokeAccess={userActions.openRevokeDialog}
                      onRestoreAccess={userActions.openRestoreAccessDialog}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <UserActionDialogs {...userActions} />

      <RoleChangeConfirmDialog
        onCancel={() => {
          setPendingRoleChange(null)
        }}
        onConfirm={() => {
          if (!pendingRoleChange) {
            return
          }

          const change = pendingRoleChange
          setPendingRoleChange(null)
          void applyUserPatch(change.userId, {
            appRole: change.nextRole,
            ...(change.nextCanCreateSites !== undefined
              ? { canCreateSites: change.nextCanCreateSites }
              : {}),
          })
        }}
        pendingChange={pendingRoleChange}
      />

      <Dialog onOpenChange={setIsInviteOpen} open={isInviteOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)]">
          <DialogHeader>
            <DialogTitle>Invite User</DialogTitle>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="invite-email">Email</FieldLabel>
              <Input
                id="invite-email"
                type="email"
                value={inviteEmail}
                onChange={(event) => {
                  setInviteEmail(event.target.value)
                }}
              />
            </Field>
            <Field>
              <FieldLabel>Role</FieldLabel>
              <Select
                onValueChange={(value) => {
                  const parsedRole = appRoleSchema.safeParse(value)
                  if (parsedRole.success) {
                    setInviteRole(parsedRole.data)
                  }
                }}
                value={inviteRole}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(isAdmin
                    ? (["ADMIN", "MANAGER", "ARTISAN"] as const)
                    : inviteRoles
                  ).map((role) => (
                    <SelectItem key={role} value={role}>
                      {role}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button
              className="min-h-11"
              disabled={isInviting || inviteEmail.trim().length === 0}
              onClick={() => {
                void handleInvite()
              }}
            >
              Send Invite
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
