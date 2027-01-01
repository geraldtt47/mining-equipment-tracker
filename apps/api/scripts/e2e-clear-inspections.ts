import "./lib/ensure-database-url"
import { prisma } from "@repo/database"

// Remove stale inspections so PowerSync does not treat inspection_photos as a read-only view.
await prisma.$transaction([
  prisma.inspectionPhoto.deleteMany(),
  prisma.inspectionItem.deleteMany(),
  prisma.inspection.deleteMany(),
])

console.log("E2E inspections cleared")
await prisma.$disconnect()
