import type { LucideIcon } from "lucide-react"
import {
  Bell,
  BrainCircuit,
  Circle,
  CircuitBoard,
  ClipboardCheck,
  Factory,
  FileSpreadsheet,
  Gauge,
  History,
  LayoutDashboard,
  RefreshCw,
  ScanSearch,
  ScrollText,
  Settings,
  Users,
} from "lucide-react"

const sidebarNavIcons: Record<string, LucideIcon> = {
  "Platform Overview": LayoutDashboard,
  "Mining Sites": Factory,
  "Users & Access": Users,
  "AI Settings": BrainCircuit,
  Notifications: Bell,
  "AI Analysis": BrainCircuit,
  "Audit Logs": ScrollText,
  "System Settings": Settings,
  "Site Dashboard": Gauge,
  "Flotation Circuits": CircuitBoard,
  "Damage Review": ScanSearch,
  "Reports & Exports": FileSpreadsheet,
  "Shift Assignments": ClipboardCheck,
  "Offline Sync": RefreshCw,
  "Inspection History": History,
}

export function getSidebarNavIcon(title: string): LucideIcon {
  return sidebarNavIcons[title] ?? Circle
}
