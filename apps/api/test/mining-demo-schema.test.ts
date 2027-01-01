import { describe, expect, test } from "bun:test"
import { readFileSync } from "node:fs"
import path from "node:path"

import {
  miningDemoAuditLogFileSchema,
  miningDemoImageManifestSchema,
  miningDemoPersonnelFileSchema,
  miningDemoSitesFileSchema,
} from "../scripts/lib/mining-demo-schema"

const fixturesDir = path.resolve(import.meta.dir, "../scripts/fixtures/mining-demo")

describe("mining demo fixtures", () => {
  test("personnel.json validates", () => {
    const raw = JSON.parse(readFileSync(path.join(fixturesDir, "personnel.json"), "utf8"))
    const parsed = miningDemoPersonnelFileSchema.parse(raw)
    expect(parsed.managers).toHaveLength(3)
    expect(parsed.artisans).toHaveLength(8)
  })

  test("sites.json validates four demo plants", () => {
    const raw = JSON.parse(readFileSync(path.join(fixturesDir, "sites.json"), "utf8"))
    const parsed = miningDemoSitesFileSchema.parse(raw)
    expect(parsed.sites).toHaveLength(4)
    expect(parsed.siteSlugs).toContain("valterra-platinum")
  })

  test("image-manifest.json maps components to before/after files", () => {
    const raw = JSON.parse(readFileSync(path.join(fixturesDir, "image-manifest.json"), "utf8"))
    const parsed = miningDemoImageManifestSchema.parse(raw)
    expect(parsed.Disperser.before).toContain("before")
    expect(parsed.Disperser.after).toContain("after")
  })

  test("audit-log.json validates scripted entries", () => {
    const raw = JSON.parse(readFileSync(path.join(fixturesDir, "audit-log.json"), "utf8"))
    const parsed = miningDemoAuditLogFileSchema.parse(raw)
    expect(parsed.entries.length).toBeGreaterThanOrEqual(8)
  })
})
