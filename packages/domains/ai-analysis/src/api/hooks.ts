import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { apiRequest } from "@repo/shared/http"
import { hierarchyQueryKeys } from "@repo/domain-hierarchy/api"
import { isVectorizationBusy } from "../services/ai"
import type {
  ActivateAiValues,
  AiQueryResponseDto,
  AiQueryValues,
  OrganizationAiSettingDto,
  UpdateAiSettingsValues,
} from "../schemas"

export function useAiSettingsQuery(options?: {
  pollWhileBusy?: boolean
  enabled?: boolean
}) {
  return useQuery({
    queryKey: hierarchyQueryKeys.aiSettings,
    enabled: options?.enabled ?? true,
    queryFn: async () => {
      const payload = await apiRequest<{
        settings: OrganizationAiSettingDto
        allowedAnalysisModels: string[]
      }>("/api/ai/settings")
      return payload
    },
    refetchInterval: (query) => {
      if (!options?.pollWhileBusy) {
        return false
      }

      const status = query.state.data?.settings.vectorizationStatus
      return status && isVectorizationBusy(status) ? 3000 : false
    },
  })
}

export function useUpdateAiSettingsMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (values: UpdateAiSettingsValues) =>
      apiRequest<{
        settings: OrganizationAiSettingDto
        allowedAnalysisModels: string[]
      }>("/api/ai/settings", {
        method: "PUT",
        body: values,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: hierarchyQueryKeys.aiSettings,
      })
    },
  })
}

export function useAiActivateMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (values: ActivateAiValues) =>
      apiRequest<{ status: "QUEUED" }>("/api/ai/activate", {
        method: "POST",
        body: values,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: hierarchyQueryKeys.aiSettings,
      })
    },
  })
}

export function useAiQueryMutation() {
  return useMutation({
    mutationFn: (values: AiQueryValues) =>
      apiRequest<AiQueryResponseDto>("/api/ai/query", {
        method: "POST",
        body: values,
      }),
  })
}
