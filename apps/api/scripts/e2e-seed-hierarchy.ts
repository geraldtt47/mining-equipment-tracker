import "./lib/ensure-database-url"
import { ensureOrganization } from "./lib/seed-users"
import { seedMiningDemoSites } from "./lib/seed-mining-sites"

const organization = await ensureOrganization()
const seededSites = await seedMiningDemoSites(organization.id, new Map())

console.log(
  `E2E mining demo sites seeded: ${seededSites.length} sites, ${seededSites.reduce((count, site) => count + site.sections.reduce((sectionCount, section) => sectionCount + section.cells.length, 0), 0)} cells.`
)

const { prisma } = await import("@repo/database")
await prisma.$disconnect()
