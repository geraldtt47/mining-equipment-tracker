import "./lib/ensure-database-url"
import { prisma } from "@repo/database"

// ComponentTemplate uses onDelete: Restrict from inspection rows — delete children first.
await prisma.$transaction([
  prisma.inspectionPhoto.deleteMany(),
  prisma.inspectionItem.deleteMany(),
  prisma.inspection.deleteMany(),
  prisma.breakdownReport.deleteMany(),
  prisma.userSiteAssignment.deleteMany(),
  prisma.userSectionSync.deleteMany(),
  prisma.site.deleteMany(),
])

console.log("E2E hierarchy cleared")
await prisma.$disconnect()
