/**
 * Clears org inspection + knowledge embeddings, then re-runs batch vectorization.
 * Use after deploy when embedding text or knowledge chunks change.
 */
import "./lib/ensure-database-url"
import { prisma } from "@repo/database"

import { ensureOrganization } from "./lib/seed-users"
import { loadBatchVectorizeOrg } from "./lib/load-batch-vectorize-org"
import { clearOrganizationEmbeddings } from "../src/lib/embedding"

async function main() {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is required for revectorization")
  }

  const organization = await ensureOrganization()
  console.log(`Clearing embeddings for organization ${organization.id}…`)
  await clearOrganizationEmbeddings(organization.id)

  console.log("Running batch vectorization…")
  const batchVectorizeOrg = await loadBatchVectorizeOrg()
  await batchVectorizeOrg({ organizationId: organization.id })
  console.log("Revectorization complete.")
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
