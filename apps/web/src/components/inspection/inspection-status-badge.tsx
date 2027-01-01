import { Badge } from "@repo/ui/components/badge"
import { cn } from "@repo/ui/lib/utils"

import {
  formatInspectionStatusLabel,
  inspectionStatusBadgeClass,
} from "@/components/inspection/inspection-status.ts"

type InspectionStatusBadgeProps = {
  status: string
  className?: string
}

export function InspectionStatusBadge({ status, className }: InspectionStatusBadgeProps) {
  return (
    <Badge className={cn(inspectionStatusBadgeClass(status), className)} variant="outline">
      {formatInspectionStatusLabel(status)}
    </Badge>
  )
}
