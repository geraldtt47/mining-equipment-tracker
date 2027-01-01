import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { apiRequest } from "@repo/shared/http"
import { hierarchyQueryKeys } from "@repo/domain-hierarchy/api"
import type { AssignmentDto, CreateAssignmentValues } from "../schemas"

export function useAssignmentsQuery(
  filters: { siteId?: string; userId?: string } = {}
) {
  return useQuery({
    queryKey: hierarchyQueryKeys.assignments(filters),
    queryFn: async () => {
      const payload = await apiRequest<{ assignments: AssignmentDto[] }>(
        "/api/assignments",
        { searchParams: { siteId: filters.siteId, userId: filters.userId } }
      )
      return payload.assignments
    },
  })
}

export function useCreateAssignmentMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (values: CreateAssignmentValues) =>
      apiRequest<{ assignment: AssignmentDto }>("/api/assignments", {
        method: "POST",
        body: values,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["assignments"] })
      await queryClient.invalidateQueries({
        queryKey: hierarchyQueryKeys.platformOverview,
      })
    },
  })
}

export function useDeleteAssignmentMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (assignmentId: string) =>
      apiRequest<void>(`/api/assignments/${assignmentId}`, {
        method: "DELETE",
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["assignments"] })
      await queryClient.invalidateQueries({
        queryKey: hierarchyQueryKeys.platformOverview,
      })
    },
  })
}
