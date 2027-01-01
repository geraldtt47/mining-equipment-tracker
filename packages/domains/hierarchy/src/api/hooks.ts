import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { apiRequest } from "@repo/shared/http"
import { siteHierarchyQueryOptions } from "./site-query-helpers"
import type { AppRole } from "@repo/shared/schemas/roles"
import type {
  ComponentTemplateDto,
  CreateCellValues,
  CreateComponentTemplateValues,
  CreateSectionValues,
  CreateSiteValues,
  FlotationCellDto,
  SectionDto,
  SiteDto,
  SitesRegistryQueryValues,
  SitesRegistryResponseDto,
  UpdateCellValues,
  UpdateSectionValues,
  UpdateSiteValues,
} from "../schemas"

export type PlatformSiteSummary = {
  site: SiteDto
  sectionCount: number
  cellCount: number
}

type PlatformOverviewUser = {
  id: string
  appRole: AppRole
}

type PlatformOverviewAssignment = {
  id: string
  userId: string
  siteId: string
}

export type PlatformOverviewDto = {
  sites: PlatformSiteSummary[]
  totalSections: number
  totalCells: number
  users: PlatformOverviewUser[]
  assignments: PlatformOverviewAssignment[]
  userCounts: {
    admin: number
    manager: number
    artisan: number
    total: number
  }
}

export const hierarchyQueryKeys = {
  sites: ["sites"] as const,
  sitesRegistry: (filters: SitesRegistryQueryValues) =>
    [
      "sites",
      "registry",
      filters.search ?? "",
      filters.status ?? "active",
      filters.page ?? 1,
      filters.pageSize ?? 20,
    ] as const,
  platformOverview: ["platform-overview"] as const,
  site: (siteId: string) => ["sites", siteId] as const,
  sections: (siteId: string) => ["sites", siteId, "sections"] as const,
  cells: (
    siteId: string,
    sectionId: string,
    search?: string,
    cellType?: string
  ) =>
    [
      "sites",
      siteId,
      "sections",
      sectionId,
      "cells",
      search ?? "",
      cellType ?? "",
    ] as const,
  components: (siteId: string) => ["sites", siteId, "components"] as const,
  assignments: (filters: { siteId?: string; userId?: string }) =>
    ["assignments", filters.siteId ?? "", filters.userId ?? ""] as const,
  users: (status: string = "active") => ["users", status] as const,
  userProfile: (userId: string) => ["users", userId, "profile"] as const,
  userWork: (userId: string, filters: Record<string, unknown>) =>
    [
      "users",
      userId,
      "work",
      filters.search ?? "",
      filters.type ?? "all",
      filters.status ?? "all",
      filters.page ?? 1,
      filters.pageSize ?? 20,
    ] as const,
  notificationSettings: (siteId: string) =>
    ["sites", siteId, "notification-settings"] as const,
  aiSettings: ["ai", "settings"] as const,
  auditLogs: (filters: { action?: string; search?: string }) =>
    ["audit-logs", filters.action ?? "", filters.search ?? ""] as const,
  systemSettings: ["system-settings"] as const,
  inspectionEvidenceSettings: ["inspection-evidence-settings"] as const,
  exportSettings: ["export-settings"] as const,
}

export function usePlatformOverviewQuery() {
  return useQuery({
    queryKey: hierarchyQueryKeys.platformOverview,
    queryFn: async (): Promise<PlatformOverviewDto> => {
      const [sitesPayload, usersPayload, assignmentsPayload] =
        await Promise.all([
          apiRequest<{ sites: SiteDto[] }>("/api/sites?includeArchived=true"),
          apiRequest<{ users: PlatformOverviewUser[] }>("/api/users"),
          apiRequest<{ assignments: PlatformOverviewAssignment[] }>(
            "/api/assignments"
          ),
        ])

      const siteSummaries: PlatformSiteSummary[] = []
      let totalSections = 0
      let totalCells = 0

      for (const site of sitesPayload.sites) {
        const sectionsPayload = await apiRequest<{ sections: SectionDto[] }>(
          `/api/sites/${site.id}/sections`
        )
        const { sections } = sectionsPayload
        totalSections += sections.length

        const cellCounts = await Promise.all(
          sections.map((section) =>
            apiRequest<{ cells: FlotationCellDto[] }>(
              `/api/sites/${site.id}/sections/${section.id}/cells`
            ).then((payload) => payload.cells.length)
          )
        )
        const cellCount = cellCounts.reduce((sum, count) => sum + count, 0)
        totalCells += cellCount

        siteSummaries.push({ site, sectionCount: sections.length, cellCount })
      }

      const { users } = usersPayload
      const userCounts = {
        admin: users.filter((user) => user.appRole === "ADMIN").length,
        manager: users.filter((user) => user.appRole === "MANAGER").length,
        artisan: users.filter((user) => user.appRole === "ARTISAN").length,
        total: users.length,
      }

      return {
        sites: siteSummaries,
        totalSections,
        totalCells,
        users,
        assignments: assignmentsPayload.assignments,
        userCounts,
      }
    },
  })
}

export function useSitesRegistryQuery(filters: SitesRegistryQueryValues) {
  return useQuery({
    queryKey: hierarchyQueryKeys.sitesRegistry(filters),
    queryFn: async () => {
      const params = new URLSearchParams()
      if (filters.search) {
        params.set("search", filters.search)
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
      return apiRequest<SitesRegistryResponseDto>(
        `/api/sites/registry${query ? `?${query}` : ""}`
      )
    },
  })
}

export function useSitesQuery(options?: {
  includeArchived?: boolean
  enabled?: boolean
}) {
  return useQuery({
    queryKey: [...hierarchyQueryKeys.sites, options?.includeArchived ?? false],
    enabled: options?.enabled ?? true,
    queryFn: async () => {
      const query = options?.includeArchived ? "?includeArchived=true" : ""
      const payload = await apiRequest<{ sites: SiteDto[] }>(
        `/api/sites${query}`
      )
      return payload.sites
    },
  })
}

export function useSiteQuery(siteId: string | undefined) {
  return useQuery({
    queryKey: hierarchyQueryKeys.site(siteId ?? ""),
    enabled: Boolean(siteId),
    ...siteHierarchyQueryOptions,
    queryFn: async () => {
      const payload = await apiRequest<{ site: SiteDto }>(
        `/api/sites/${siteId}`
      )
      return payload.site
    },
  })
}

export function useCreateSiteMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (values: CreateSiteValues) =>
      apiRequest<{ site: SiteDto }>("/api/sites", {
        method: "POST",
        body: values,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: hierarchyQueryKeys.sites,
      })
      await queryClient.invalidateQueries({
        queryKey: hierarchyQueryKeys.platformOverview,
      })
      await queryClient.invalidateQueries({ queryKey: ["sites", "registry"] })
      await queryClient.invalidateQueries({ queryKey: ["audit-logs"] })
    },
  })
}

export function useUpdateSiteMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: { siteId: string; values: UpdateSiteValues }) =>
      apiRequest<{ site: SiteDto }>(`/api/sites/${input.siteId}`, {
        method: "PATCH",
        body: input.values,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: hierarchyQueryKeys.sites,
      })
      await queryClient.invalidateQueries({
        queryKey: hierarchyQueryKeys.platformOverview,
      })
      await queryClient.invalidateQueries({ queryKey: ["sites", "registry"] })
      await queryClient.invalidateQueries({ queryKey: ["audit-logs"] })
    },
  })
}

export function useArchiveSiteMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (siteId: string) =>
      apiRequest<{ site: SiteDto }>(`/api/sites/${siteId}/archive`, {
        method: "POST",
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: hierarchyQueryKeys.sites,
      })
      await queryClient.invalidateQueries({
        queryKey: hierarchyQueryKeys.platformOverview,
      })
      await queryClient.invalidateQueries({ queryKey: ["sites", "registry"] })
      await queryClient.invalidateQueries({ queryKey: ["audit-logs"] })
    },
  })
}

export function useRestoreSiteMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (siteId: string) =>
      apiRequest<{ site: SiteDto }>(`/api/sites/${siteId}/restore`, {
        method: "POST",
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: hierarchyQueryKeys.sites,
      })
      await queryClient.invalidateQueries({
        queryKey: hierarchyQueryKeys.platformOverview,
      })
      await queryClient.invalidateQueries({ queryKey: ["sites", "registry"] })
      await queryClient.invalidateQueries({ queryKey: ["audit-logs"] })
    },
  })
}

export function useDeleteSiteMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (siteId: string) =>
      apiRequest<void>(`/api/sites/${siteId}`, { method: "DELETE" }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: hierarchyQueryKeys.sites,
      })
      await queryClient.invalidateQueries({
        queryKey: hierarchyQueryKeys.platformOverview,
      })
      await queryClient.invalidateQueries({ queryKey: ["sites", "registry"] })
      await queryClient.invalidateQueries({ queryKey: ["audit-logs"] })
    },
  })
}

export function useSectionsQuery(siteId: string | undefined) {
  return useQuery({
    queryKey: hierarchyQueryKeys.sections(siteId ?? ""),
    enabled: Boolean(siteId),
    ...siteHierarchyQueryOptions,
    queryFn: async () => {
      const payload = await apiRequest<{ sections: SectionDto[] }>(
        `/api/sites/${siteId}/sections`
      )
      return payload.sections
    },
  })
}

export function useCreateSectionMutation(siteId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (values: CreateSectionValues) =>
      apiRequest<{ section: SectionDto }>(`/api/sites/${siteId}/sections`, {
        method: "POST",
        body: values,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: hierarchyQueryKeys.sections(siteId),
      })
    },
  })
}

export function useUpdateSectionMutation(siteId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: { sectionId: string; values: UpdateSectionValues }) =>
      apiRequest<{ section: SectionDto }>(
        `/api/sites/${siteId}/sections/${input.sectionId}`,
        { method: "PATCH", body: input.values }
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: hierarchyQueryKeys.sections(siteId),
      })
    },
  })
}

export function useDeleteSectionMutation(siteId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (sectionId: string) =>
      apiRequest<void>(`/api/sites/${siteId}/sections/${sectionId}`, {
        method: "DELETE",
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: hierarchyQueryKeys.sections(siteId),
      })
    },
  })
}

export function useCellsQuery(
  siteId: string | undefined,
  sectionId: string | undefined,
  filters: { search?: string; cellType?: string } = {}
) {
  return useQuery({
    queryKey: hierarchyQueryKeys.cells(
      siteId ?? "",
      sectionId ?? "",
      filters.search,
      filters.cellType
    ),
    enabled: Boolean(siteId && sectionId),
    queryFn: async () => {
      const payload = await apiRequest<{ cells: FlotationCellDto[] }>(
        `/api/sites/${siteId}/sections/${sectionId}/cells`,
        {
          searchParams: {
            search: filters.search,
            cellType: filters.cellType,
          },
        }
      )
      return payload.cells
    },
  })
}

export function useCreateCellMutation(siteId: string, sectionId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (values: CreateCellValues) =>
      apiRequest<{ cell: FlotationCellDto }>(
        `/api/sites/${siteId}/sections/${sectionId}/cells`,
        { method: "POST", body: values }
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["sites", siteId] })
      await queryClient.invalidateQueries({ queryKey: ["assignments"] })
    },
  })
}

export function useCellQuery(cellId: string | undefined) {
  return useQuery({
    queryKey: ["cells", cellId ?? ""],
    enabled: Boolean(cellId),
    ...siteHierarchyQueryOptions,
    queryFn: async () => {
      const payload = await apiRequest<{ cell: FlotationCellDto }>(
        `/api/cells/${cellId}`
      )
      return payload.cell
    },
  })
}

export function useUpdateCellMutation(siteId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: { cellId: string; values: UpdateCellValues }) =>
      apiRequest<{ cell: FlotationCellDto }>(`/api/cells/${input.cellId}`, {
        method: "PATCH",
        body: input.values,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["sites", siteId] })
      await queryClient.invalidateQueries({ queryKey: ["assignments"] })
    },
  })
}

export function useDeleteCellMutation(siteId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (cellId: string) =>
      apiRequest<void>(`/api/cells/${cellId}`, { method: "DELETE" }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["sites", siteId] })
    },
  })
}

export function useComponentsQuery(siteId: string | undefined) {
  return useQuery({
    queryKey: hierarchyQueryKeys.components(siteId ?? ""),
    enabled: Boolean(siteId),
    ...siteHierarchyQueryOptions,
    queryFn: async () => {
      const payload = await apiRequest<{ components: ComponentTemplateDto[] }>(
        `/api/sites/${siteId}/components`
      )
      return payload.components
    },
  })
}

export { isApiNotFoundError, isSiteNotFoundError } from "./site-query-helpers"

export function useCreateComponentMutation(siteId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (values: CreateComponentTemplateValues) =>
      apiRequest<{ component: ComponentTemplateDto }>(
        `/api/sites/${siteId}/components`,
        { method: "POST", body: values }
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: hierarchyQueryKeys.components(siteId),
      })
    },
  })
}

export function useDeleteComponentMutation(siteId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (componentId: string) =>
      apiRequest<void>(`/api/sites/${siteId}/components/${componentId}`, {
        method: "DELETE",
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: hierarchyQueryKeys.components(siteId),
      })
    },
  })
}

export function useReorderComponentsMutation(siteId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (orderedIds: string[]) =>
      apiRequest<{ components: ComponentTemplateDto[] }>(
        `/api/sites/${siteId}/components/reorder`,
        { method: "PATCH", body: { orderedIds } }
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: hierarchyQueryKeys.components(siteId),
      })
    },
  })
}
