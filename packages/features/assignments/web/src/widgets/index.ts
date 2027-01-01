/** Compose-ready assignment data hooks for manager/artisan surfaces (UI stays in apps/web until `@/` decoupling). */
export {
  useAssignmentsQuery,
  useCreateAssignmentMutation,
  useDeleteAssignmentMutation,
} from "@repo/domain-assignments/api"

export type {
  AssignmentDto,
  CreateAssignmentValues,
} from "@repo/domain-assignments/schemas"
