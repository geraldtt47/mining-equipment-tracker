import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { apiRequest } from "@repo/shared/http"
import { hierarchyQueryKeys } from "@repo/domain-hierarchy/api"
import type { AuditLogDto, AuditLogQueryValues } from "../schemas/audit-log"
import type {
  ExportLogoPresignValues,
  ExportSettingsDto,
  InspectionEvidenceSettingsDto,
  SystemSettingsDto,
  UpdateOrganizationSettingsValues,
} from "../schemas/system-settings"
import type {
  SiteNotificationSettingDto,
  UpdateNotificationSettingsValues,
} from "../schemas/notification-settings"
import type {
  OrgUserDto,
  PatchUserValues,
  UserProfileDto,
  UserWorkQueryValues,
  UserWorkResponseDto,
  UsersListStatus,
} from "../schemas/users"

export function useUsersQuery(
  options: boolean | { enabled?: boolean; status?: UsersListStatus } = true
) {
  const resolvedOptions =
    typeof options === "boolean" ? { enabled: options } : options
  const enabled = resolvedOptions.enabled ?? true
  const status = resolvedOptions.status ?? "active"

  return useQuery({
    queryKey: hierarchyQueryKeys.users(status),
    enabled,
    queryFn: async () => {
      const payload = await apiRequest<{ users: OrgUserDto[] }>("/api/users", {
        searchParams: { status },
      })
      return payload.users
    },
  })
}

export function useUserProfileQuery(userId: string | undefined) {
  return useQuery({
    queryKey: hierarchyQueryKeys.userProfile(userId ?? ""),
    enabled: Boolean(userId),
    queryFn: async () => {
      const payload = await apiRequest<{ profile: UserProfileDto }>(
        `/api/users/${userId}`
      )
      return payload.profile
    },
  })
}

export function useUserWorkQuery(
  userId: string | undefined,
  filters: UserWorkQueryValues
) {
  return useQuery({
    queryKey: hierarchyQueryKeys.userWork(userId ?? "", filters),
    enabled: Boolean(userId),
    queryFn: async () => {
      const params = new URLSearchParams()
      if (filters.search) {
        params.set("search", filters.search)
      }
      if (filters.type) {
        params.set("type", filters.type)
      }
      if (filters.status) {
        params.set("status", filters.status)
      }
      if (filters.page) {
        params.set("page", String(filters.page))
      }
      if (filters.pageSize) {
        params.set("pageSize", String(filters.pageSize))
      }
      const query = params.toString()
      return apiRequest<UserWorkResponseDto>(
        `/api/users/${userId}/work${query ? `?${query}` : ""}`
      )
    },
  })
}

export function useArchiveUserMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (userId: string) =>
      apiRequest<{ user: OrgUserDto }>(`/api/users/${userId}/archive`, {
        method: "POST",
      }),
    onSuccess: async (_data, userId) => {
      await queryClient.invalidateQueries({ queryKey: ["users"] })
      await queryClient.invalidateQueries({
        queryKey: hierarchyQueryKeys.userProfile(userId),
      })
      await queryClient.invalidateQueries({
        queryKey: hierarchyQueryKeys.platformOverview,
      })
    },
  })
}

export function useRestoreUserMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (userId: string) =>
      apiRequest<{ user: OrgUserDto }>(`/api/users/${userId}/restore`, {
        method: "POST",
      }),
    onSuccess: async (_data, userId) => {
      await queryClient.invalidateQueries({ queryKey: ["users"] })
      await queryClient.invalidateQueries({
        queryKey: hierarchyQueryKeys.userProfile(userId),
      })
      await queryClient.invalidateQueries({
        queryKey: hierarchyQueryKeys.platformOverview,
      })
    },
  })
}

export function useRevokeUserAccessMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (userId: string) =>
      apiRequest<{ user: OrgUserDto }>(`/api/users/${userId}/revoke-access`, {
        method: "POST",
      }),
    onSuccess: async (_data, userId) => {
      await queryClient.invalidateQueries({ queryKey: ["users"] })
      await queryClient.invalidateQueries({
        queryKey: hierarchyQueryKeys.userProfile(userId),
      })
    },
  })
}

export function useRestoreUserAccessMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (userId: string) =>
      apiRequest<{ user: OrgUserDto }>(`/api/users/${userId}/restore-access`, {
        method: "POST",
      }),
    onSuccess: async (_data, userId) => {
      await queryClient.invalidateQueries({ queryKey: ["users"] })
      await queryClient.invalidateQueries({
        queryKey: hierarchyQueryKeys.userProfile(userId),
      })
    },
  })
}

export function usePatchUserMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: { userId: string; values: PatchUserValues }) =>
      apiRequest<{ user: OrgUserDto }>(`/api/users/${input.userId}`, {
        method: "PATCH",
        body: input.values,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["users"] })
      await queryClient.invalidateQueries({
        queryKey: hierarchyQueryKeys.platformOverview,
      })
    },
  })
}

export function useAssignUserAvatarMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (userId: string) =>
      apiRequest<{ user: OrgUserDto }>(`/api/users/${userId}/assign-avatar`, {
        method: "POST",
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["users"] })
    },
  })
}

export function useNotificationSettingsQuery(siteId: string | undefined) {
  return useQuery({
    queryKey: hierarchyQueryKeys.notificationSettings(siteId ?? ""),
    enabled: Boolean(siteId),
    queryFn: async () => {
      const payload = await apiRequest<{
        settings: SiteNotificationSettingDto
      }>(`/api/sites/${siteId}/notification-settings`)
      return payload.settings
    },
  })
}

export function useUpdateNotificationSettingsMutation(siteId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (values: UpdateNotificationSettingsValues) =>
      apiRequest<{ settings: SiteNotificationSettingDto }>(
        `/api/sites/${siteId}/notification-settings`,
        { method: "PUT", body: values }
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: hierarchyQueryKeys.notificationSettings(siteId),
      })
    },
  })
}

export function useAuditLogsQuery(filters: AuditLogQueryValues = {}) {
  return useQuery({
    queryKey: hierarchyQueryKeys.auditLogs(filters),
    queryFn: async (): Promise<AuditLogDto[]> => {
      const payload = await apiRequest<{ auditLogs: AuditLogDto[] }>(
        "/api/audit-logs",
        {
          searchParams: {
            action: filters.action,
            search: filters.search,
          },
        }
      )

      return payload.auditLogs
    },
  })
}

export function useSystemSettingsQuery() {
  return useQuery({
    queryKey: hierarchyQueryKeys.systemSettings,
    queryFn: async (): Promise<SystemSettingsDto> =>
      apiRequest<SystemSettingsDto>("/api/settings/system"),
  })
}

export function useUpdateSystemSettingsMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (values: UpdateOrganizationSettingsValues) =>
      apiRequest<{ organization: SystemSettingsDto["organization"] }>(
        "/api/settings/system",
        {
          method: "PUT",
          body: values,
        }
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: hierarchyQueryKeys.systemSettings,
      })
      await queryClient.invalidateQueries({
        queryKey: hierarchyQueryKeys.inspectionEvidenceSettings,
      })
      await queryClient.invalidateQueries({
        queryKey: hierarchyQueryKeys.exportSettings,
      })
    },
  })
}

export function useExportSettingsQuery() {
  return useQuery({
    queryKey: hierarchyQueryKeys.exportSettings,
    queryFn: async (): Promise<ExportSettingsDto> =>
      apiRequest<ExportSettingsDto>("/api/settings/exports"),
  })
}

export function useExportLogoPresignMutation() {
  return useMutation({
    mutationFn: (values: ExportLogoPresignValues) =>
      apiRequest<{ uploadUrl: string; storageKey: string; expiresAt: string }>(
        "/api/settings/export-logo/presign",
        { method: "POST", body: values }
      ),
  })
}

export function useInspectionEvidenceSettingsQuery() {
  return useQuery({
    queryKey: hierarchyQueryKeys.inspectionEvidenceSettings,
    queryFn: async (): Promise<InspectionEvidenceSettingsDto> =>
      apiRequest<InspectionEvidenceSettingsDto>(
        "/api/settings/inspection-evidence"
      ),
  })
}
