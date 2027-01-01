import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@repo/shared/http"
import type {
  BreakdownReportDto,
  CreateBreakdownReportValues,
} from "../schemas/breakdown"

export function useCreateBreakdownMutation() {
  return useMutation({
    mutationFn: (values: CreateBreakdownReportValues) =>
      apiRequest<{ report: BreakdownReportDto }>("/api/breakdown-reports", {
        method: "POST",
        body: values,
      }),
  })
}

export function useMediaViewMutation() {
  return useMutation({
    mutationFn: (storageKey: string) =>
      apiRequest<{ viewUrl: string; storageKey: string; expiresAt: string }>(
        "/api/media/view",
        { method: "POST", body: { storageKey } }
      ),
  })
}
