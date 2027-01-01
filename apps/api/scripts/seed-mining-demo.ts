/**
 * Mining demo seed — personnel, 4 mining sites, inspections, AI defaults.
 *
 * Flags (argv):
 *   --sync-passwords   Reset all demo user passwords to fixture values
 *   --vectorize        Run batch vectorization after seed (requires OPENAI_API_KEY)
 *   --no-photos        Skip uploading component damage photos
 */
import "./lib/ensure-database-url"
import { getAuth } from "@repo/auth"
import { prisma } from "@repo/database"

import { ensureOrganization } from "./lib/seed-users"
import { ensureOrgAiSetting } from "./lib/seed-ai-settings"
import { seedMiningDemoPersonnel, syncMiningDemoPasswords } from "./lib/seed-personnel"
import { seedMiningDemoSites, seedCrossSiteArtisanDemo } from "./lib/seed-mining-sites"
import { seedMiningDemoInspections } from "./lib/seed-inspections"
import { seedMiningDemoAiKnowledge } from "./lib/seed-ai-knowledge"
import { seedMiningDemoAuditLogs } from "./lib/seed-audit-logs"
import { loadBatchVectorizeOrg } from "./lib/load-batch-vectorize-org"
import { ensureMinioReachable } from "./lib/ensure-minio-reachable"
import { MINING_DEMO_SITES } from "./fixtures/mining-demo.fixture"

function hasFlag(flag: string): boolean {
  return process.argv.includes(flag)
}

async function main() {
  if (!process.env.BETTER_AUTH_SECRET) {
    process.env.BETTER_AUTH_SECRET = "local-dev-only-better-auth-secret-min-32-chars"
  }

  const syncPasswords = hasFlag("--sync-passwords")
  const withPhotos = !hasFlag("--no-photos")
  const vectorize = hasFlag("--vectorize")
  const auth = getAuth()

  const organization = await ensureOrganization()
  await ensureOrgAiSetting(organization.id, { aiEnabled: true })

  if (withPhotos) {
    await ensureMinioReachable()
  }

  const emailToUserId = await seedMiningDemoPersonnel(auth, organization.id, {
    syncPasswords,
  })

  if (syncPasswords) {
    await syncMiningDemoPasswords()
  }

  const seededSites = await seedMiningDemoSites(organization.id, emailToUserId)
  await seedCrossSiteArtisanDemo(emailToUserId, seededSites)
  const inspectionCount = await seedMiningDemoInspections(seededSites, emailToUserId, {
    withPhotos,
  })
  await seedMiningDemoAiKnowledge(organization.id, seededSites, emailToUserId)
  await seedMiningDemoAuditLogs(organization.id, emailToUserId, seededSites)

  const totalCells = seededSites.reduce(
    (count, site) => count + site.sections.reduce((sectionCount, section) => sectionCount + section.cells.length, 0),
    0
  )

  if (vectorize) {
    console.log("Running batch vectorization…")
    const batchVectorizeOrg = await loadBatchVectorizeOrg()
    await batchVectorizeOrg({ organizationId: organization.id })
    console.log("Vectorization complete.")
  }

  console.log(
    `Mining demo seed complete: ${MINING_DEMO_SITES.length} sites, ${totalCells} cells, ${inspectionCount} inspections, photos ${withPhotos ? "on" : "off"}.`
  )
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
