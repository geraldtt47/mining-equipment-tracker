import { readFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

import {
  miningDemoAuditLogFileSchema,
  miningDemoImageManifestSchema,
  miningDemoInspectionScoresSchema,
  miningDemoPersonnelFileSchema,
  miningDemoSitesFileSchema,
  type MiningDemoAuditLogFixture,
  type MiningDemoPersonnelFixture,
  type MiningDemoSiteFixture,
} from "./mining-demo-schema"
import {
  buildInspectionScoresLookup,
  fillMissingComponentScores,
  parseHeatMapScoresCsv,
} from "@repo/domain-hierarchy/services"

const fixturesDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../fixtures/mining-demo"
)

function readJsonFile<Parsed>(
  filename: string,
  parser: (value: unknown) => Parsed
): Parsed {
  const filePath = path.join(fixturesDir, filename)
  const raw = readFileSync(filePath, "utf8")
  return parser(JSON.parse(raw))
}

const personnelFile = readJsonFile("personnel.json", (value) =>
  miningDemoPersonnelFileSchema.parse(value)
)

const sitesFile = readJsonFile("sites.json", (value) =>
  miningDemoSitesFileSchema.parse(value)
)

export const MINING_DEMO_ADMIN: MiningDemoPersonnelFixture = personnelFile.admin
export const MINING_DEMO_MANAGERS: MiningDemoPersonnelFixture[] =
  personnelFile.managers
export const MINING_DEMO_ARTISANS: MiningDemoPersonnelFixture[] =
  personnelFile.artisans
export const MINING_DEMO_PERSONNEL: MiningDemoPersonnelFixture[] = [
  MINING_DEMO_ADMIN,
  ...MINING_DEMO_MANAGERS,
  ...MINING_DEMO_ARTISANS,
]

export const MINING_DEMO_SITE_SLUGS = sitesFile.siteSlugs
export const MINING_DEMO_SITES: MiningDemoSiteFixture[] = sitesFile.sites

export const MINING_DEMO_IMAGE_MANIFEST = readJsonFile(
  "image-manifest.json",
  (value) => miningDemoImageManifestSchema.parse(value)
)

export const MINING_DEMO_AUDIT_LOG_ENTRIES: MiningDemoAuditLogFixture[] =
  readJsonFile(
    "audit-log.json",
    (value) => miningDemoAuditLogFileSchema.parse(value).entries
  )

export const DAMAGE_NOTES = [
  "Visible wear; monitor weekly.",
  "Score 2 defect; schedule replacement within 30 days.",
  "Severe damage noted; escalate to maintenance planner.",
  "Bearing noise reported during last shift.",
  "Corrosion on stand pipe; fitter follow-up required.",
] as const

/** @deprecated Use MINING_DEMO_IMAGE_MANIFEST instead. */
export const COMPONENT_PHOTO_SLUGS: Record<string, string> = Object.fromEntries(
  Object.entries(MINING_DEMO_IMAGE_MANIFEST).map(([componentName, entry]) => [
    componentName,
    entry.slug,
  ])
)

const explicitScores = readJsonFile("inspection-scores.json", (value) =>
  miningDemoInspectionScoresSchema.parse(value)
)

const referenceCsvPath = path.join(fixturesDir, "floatation-cells-heat-map.csv")

const csvLookup = buildInspectionScoresLookup(
  parseHeatMapScoresCsv(readFileSync(referenceCsvPath, "utf8"))
)

export function getInspectionScoresForCell(
  siteSlug: string,
  cellNumber: string,
  seed: number
): Record<string, number> {
  const explicitSiteScores = explicitScores[siteSlug]?.[cellNumber]
  if (explicitSiteScores) {
    return fillMissingComponentScores(explicitSiteScores, seed)
  }

  const csvScores = csvLookup.get(cellNumber.toLowerCase())
  if (csvScores) {
    return fillMissingComponentScores(csvScores, seed)
  }

  return fillMissingComponentScores({}, seed)
}

export function getComponentPhotoManifest(componentName: string) {
  return MINING_DEMO_IMAGE_MANIFEST[componentName]
}
