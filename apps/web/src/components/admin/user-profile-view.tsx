import { useEffect, useState } from "react"
import { CalendarDays, UserCog } from "lucide-react"

import { Badge } from "@repo/ui/components/badge"
import {
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@repo/ui/components/breadcrumb"
import { PageBackBreadcrumbs } from "@/components/layout/page-back-breadcrumbs.tsx"
import { PresignedAvatar } from "@/components/presigned-avatar.tsx"
import { Button } from "@repo/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardTitle,
} from "@repo/ui/components/card"
import { Input } from "@repo/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table"
import { UserActionDialogs } from "@/components/admin/user-action-dialogs.tsx"
import { UserActionToolbar } from "@/components/admin/user-action-toolbar.tsx"
import { inspectionStatusBadgeClass } from "@/components/inspection/inspection-status.ts"
import { UserProfileSkeleton } from "@/components/skeletons/user-profile-skeleton.tsx"
import { useUserActionDialogs } from "@/hooks/use-user-action-dialogs.ts"
import { getSessionAppRole } from "@/lib/session-app-role.ts"
import { authClient } from "@/lib/auth-client.ts"
import { useUserProfileQuery, useUserWorkQuery } from "@repo/domain-users/api"
import type {
  UserSiteManagerDto,
  UserWorkQueryValues,
} from "@repo/domain-users/schemas"

type UserProfileViewProps = {
  userId: string
}

const workTypeOptions = [
  { value: "all", label: "All Types" },
  { value: "inspection", label: "Inspections" },
  { value: "breakdown", label: "Breakdown reports" },
] as const

const workStatusOptions = [
  { value: "all", label: "All Statuses" },
  { value: "DRAFT", label: "Draft" },
  { value: "SUBMITTED", label: "Submitted" },
  { value: "FILED", label: "Filed" },
] as const

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)

  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase()
  }

  return name.slice(0, 2).toUpperCase()
}

function formatWorkType(type: string): string {
  if (type === "breakdown") {
    return "Breakdown"
  }

  return "Inspection"
}

type OversightManager = {
  id: string
  name: string
  email: string
  image?: string | null
  sites: string[]
}

function collectOversightManagers(
  siteManagers: UserSiteManagerDto[]
): OversightManager[] {
  const managerMap = new Map<string, OversightManager>()

  for (const siteManager of siteManagers) {
    for (const manager of siteManager.managers) {
      const existing = managerMap.get(manager.id)
      if (existing) {
        if (!existing.sites.includes(siteManager.siteName)) {
          existing.sites.push(siteManager.siteName)
        }
        continue
      }

      managerMap.set(manager.id, {
        id: manager.id,
        name: manager.name,
        email: manager.email,
        image: manager.image,
        sites: [siteManager.siteName],
      })
    }
  }

  return [...managerMap.values()].sort((left, right) =>
    left.name.localeCompare(right.name)
  )
}

function workStatusBadgeClass(status: string): string | undefined {
  return inspectionStatusBadgeClass(status)
}

export function UserProfileView({ userId }: UserProfileViewProps) {
  const { data: session } = authClient.useSession()
  const actorRole = getSessionAppRole(session?.user)
  const actorId = session?.user?.id ?? ""
  const userActions = useUserActionDialogs()
  const { data: profile, isPending, isError } = useUserProfileQuery(userId)

  const [searchInput, setSearchInput] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [workType, setWorkType] = useState<UserWorkQueryValues["type"]>("all")
  const [workStatus, setWorkStatus] =
    useState<UserWorkQueryValues["status"]>("all")
  const [page, setPage] = useState(1)
  const pageSize = 20

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim())
      setPage(1)
    }, 300)

    return () => {
      window.clearTimeout(timeoutId)
    }
  }, [searchInput])

  const workFilters: UserWorkQueryValues = {
    search: debouncedSearch || undefined,
    type: workType,
    status: workStatus,
    page,
    pageSize,
  }

  const { data: workData, isPending: isWorkPending } = useUserWorkQuery(
    userId,
    workFilters
  )
  const workItems = workData?.items ?? []
  const pagination = workData?.pagination

  if (isPending) {
    return <UserProfileSkeleton />
  }

  if (isError || !profile) {
    return (
      <p className="text-muted-foreground">
        Could not load user profile. The user may be outside your access scope.
      </p>
    )
  }

  const isArchived = profile.archivedAt !== null
  const lifecycleLabel = isArchived
    ? "Archived"
    : profile.accessRevoked
      ? "Access revoked"
      : "Active"
  const oversightManagers = collectOversightManagers(profile.siteManagers)

  return (
    <div className="flex flex-col gap-6">
      <PageBackBreadcrumbs backTo="/admin/users">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbPage>{profile.name}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </PageBackBreadcrumbs>

      <Card className="overflow-hidden">
        <div className="border-b bg-muted/30">
          <div className="flex flex-col gap-6 p-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex min-w-0 flex-col gap-5 sm:flex-row sm:items-start">
              <PresignedAvatar
                className="size-20 shrink-0 shadow-sm ring-2 ring-background"
                fallback={getInitials(profile.name)}
                fallbackClassName="text-xl font-medium"
                imageField={profile.image}
              />

              <div className="min-w-0 space-y-3">
                <div className="space-y-1">
                  <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                    User profile
                  </p>
                  <h1 className="text-2xl font-semibold tracking-tight text-balance">
                    {profile.name}
                  </h1>
                  <p className="text-sm text-muted-foreground">
                    {profile.email}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">{profile.appRole}</Badge>
                  <Badge
                    className={
                      isArchived || profile.accessRevoked
                        ? undefined
                        : "border-green-600/20 bg-green-500/10 text-green-700 dark:border-green-500/30 dark:bg-green-500/15 dark:text-green-400"
                    }
                    variant={
                      isArchived || profile.accessRevoked
                        ? "destructive"
                        : "outline"
                    }
                  >
                    {lifecycleLabel}
                  </Badge>
                  {profile.canCreateSites ? (
                    <Badge variant="outline">Can create sites</Badge>
                  ) : null}
                </div>

                <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <CalendarDays aria-hidden className="size-3.5 shrink-0" />
                  Member since{" "}
                  <span className="font-medium text-foreground">
                    {new Date(profile.memberSince).toLocaleDateString(
                      undefined,
                      {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      }
                    )}
                  </span>
                </p>
              </div>
            </div>

            <UserActionToolbar
              actorId={actorId}
              actorRole={actorRole}
              showView={false}
              user={profile}
              variant="labeled"
              onArchive={userActions.openArchiveDialog}
              onRestore={userActions.openRestoreDialog}
              onRevokeAccess={userActions.openRevokeDialog}
              onRestoreAccess={userActions.openRestoreAccessDialog}
            />
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="border-b bg-muted/30">
          <div className="flex flex-col gap-6 p-6 lg:flex-row lg:items-stretch lg:justify-between">
            <div className="min-w-0 flex-1 space-y-3">
              <div>
                <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  Work history
                </p>
                <CardTitle className="mt-1 text-xl">Recent work</CardTitle>
                <CardDescription className="mt-1 max-w-xl">
                  Inspections and breakdown reports filed by{" "}
                  {profile.name.split(" ")[0]} on assigned sites.
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-4 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground">
                    Submitted inspections
                  </p>
                  <p className="font-semibold tabular-nums">
                    {profile.workSummary.inspectionsSubmitted}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">
                    Breakdown reports
                  </p>
                  <p className="font-semibold tabular-nums">
                    {profile.workSummary.breakdownReportsFiled}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">
                    Mining sites inspected
                  </p>
                  <p className="font-semibold tabular-nums">
                    {profile.workSummary.sitesInspected}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">
                    Cells inspected
                  </p>
                  <p className="font-semibold tabular-nums">
                    {profile.workSummary.cellsInspected}
                  </p>
                </div>
              </div>
            </div>

            <div
              aria-label="Site manager oversight"
              className="flex min-w-0 flex-col gap-4 rounded-xl border border-amber-600/25 bg-amber-500/[0.06] p-4 shadow-xs lg:max-w-sm lg:flex-1 dark:border-amber-500/30 dark:bg-amber-500/10"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-amber-500/15 text-amber-800 dark:bg-amber-500/20 dark:text-amber-400">
                    <UserCog aria-hidden className="size-4" />
                  </span>
                  <p className="text-sm font-semibold tracking-tight">
                    Reports to
                  </p>
                </div>
                <p className="text-xs text-muted-foreground">
                  Assigned site manager
                </p>
              </div>
              {profile.appRole === "ADMIN" ? (
                <p className="text-sm text-muted-foreground">
                  Platform admins are not assigned to a site manager.
                </p>
              ) : oversightManagers.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No site manager is assigned to this user&apos;s sites yet.
                </p>
              ) : (
                <div className="flex flex-col gap-3">
                  {oversightManagers.map((manager) => (
                    <div
                      key={manager.id}
                      className="flex gap-3 rounded-lg border border-amber-600/15 bg-card/90 p-3 dark:border-amber-500/20"
                    >
                      <PresignedAvatar
                        className="size-14 shrink-0 ring-2 ring-amber-500/40 ring-offset-2 ring-offset-card"
                        fallback={getInitials(manager.name)}
                        fallbackClassName="text-sm font-medium"
                        imageField={manager.image}
                      />
                      <div className="min-w-0 space-y-1">
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <p className="truncate font-semibold">
                            {manager.name}
                          </p>
                          <Badge
                            className="shrink-0 border-amber-600/25 bg-amber-500/15 text-[10px] text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300"
                            variant="outline"
                          >
                            Manager
                          </Badge>
                        </div>
                        <p className="truncate text-xs text-muted-foreground">
                          {manager.email}
                        </p>
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {manager.sites.map((siteName) => (
                            <Badge
                              key={siteName}
                              className="text-[10px]"
                              variant="secondary"
                            >
                              {siteName}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <CardContent className="flex flex-col gap-4 pt-6">
          <div className="flex flex-col gap-3 border-b pb-4 lg:flex-row">
            <Input
              aria-label="Search work by site or cell no."
              className="bg-background lg:max-w-sm"
              placeholder="Search site or cell no."
              value={searchInput}
              onChange={(event) => {
                setSearchInput(event.target.value)
              }}
            />
            <Select
              value={workType}
              onValueChange={(value) => {
                setWorkType(value as UserWorkQueryValues["type"])
                setPage(1)
              }}
            >
              <SelectTrigger
                aria-label="Filter by work type"
                className="w-full bg-background lg:w-44"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {workTypeOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={workStatus}
              onValueChange={(value) => {
                setWorkStatus(value as UserWorkQueryValues["status"])
                setPage(1)
              }}
            >
              <SelectTrigger
                aria-label="Filter by status"
                className="w-full bg-background lg:w-44"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {workStatusOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead>Date</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Site</TableHead>
                  <TableHead>Cell No.</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isWorkPending ? (
                  <TableRow>
                    <TableCell className="text-muted-foreground" colSpan={5}>
                      Loading work history…
                    </TableCell>
                  </TableRow>
                ) : workItems.length === 0 ? (
                  <TableRow>
                    <TableCell className="text-muted-foreground" colSpan={5}>
                      No work records match these filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  workItems.map((workItem) => (
                    <TableRow key={`${workItem.type}-${workItem.id}`}>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {new Date(workItem.date).toLocaleString()}
                      </TableCell>
                      <TableCell>{formatWorkType(workItem.type)}</TableCell>
                      <TableCell className="font-medium">
                        {workItem.siteName}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {workItem.cellNumber}
                      </TableCell>
                      <TableCell>
                        <Badge
                          className={workStatusBadgeClass(workItem.status)}
                          variant="outline"
                        >
                          {workItem.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {pagination && pagination.totalPages > 1 ? (
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                Page {pagination.page} of {pagination.totalPages}
              </p>
              <div className="flex gap-2">
                <Button
                  disabled={pagination.page <= 1}
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setPage((currentPage) => Math.max(1, currentPage - 1))
                  }}
                >
                  Previous
                </Button>
                <Button
                  disabled={pagination.page >= pagination.totalPages}
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setPage((currentPage) => currentPage + 1)
                  }}
                >
                  Next
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <UserActionDialogs {...userActions} />
    </div>
  )
}
