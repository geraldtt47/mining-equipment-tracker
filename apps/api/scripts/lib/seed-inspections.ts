import { readFile } from "node:fs/promises"
import path from "node:path"
import { randomUUID } from "node:crypto"
import { prisma } from "@repo/database"

import {
  DAMAGE_NOTES,
  getComponentPhotoManifest,
  getInspectionScoresForCell,
} from "../fixtures/mining-demo.fixture"
import { findSiteFixture, type SeededMiningSite } from "./seed-mining-sites"
import {
  biweeklyMondays,
  getPlaceholderImagesRoot,
  latestMondayOnOrBefore,
} from "./seed-helpers"
import { putObjectBytes } from "../../src/lib/minio"
import { DEFAULT_COMPONENT_TEMPLATE_NAMES } from "@repo/domain-hierarchy/schemas"

function clampScore(score: number): number {
  return Math.max(1, Math.min(5, score))
}

function varyHistoricalScore(
  score: number,
  componentIndex: number,
  dateIndex: number
): number {
  if (score <= 2) {
    return score
  }

  const delta = (componentIndex + dateIndex) % 3 === 0 ? 1 : 0
  return clampScore(score + delta)
}

function damageNoteForScore(score: number, seed: number): string | null {
  if (score > 2) {
    return null
  }

  return DAMAGE_NOTES[seed % DAMAGE_NOTES.length] ?? DAMAGE_NOTES[0]
}

export async function seedMiningDemoInspections(
  seededSites: SeededMiningSite[],
  emailToUserId: Map<string, string>,
  options: { withPhotos?: boolean } = {}
): Promise<number> {
  const withPhotos = options.withPhotos ?? true
  const latestMonday = latestMondayOnOrBefore(new Date())
  let inspectionCount = 0
  let photoCount = 0

  for (const seededSite of seededSites) {
    const siteFixture = findSiteFixture(seededSite.slug)
    if (!siteFixture) {
      continue
    }

    const components = await prisma.componentTemplate.findMany({
      where: { siteId: seededSite.siteId },
      orderBy: { sortOrder: "asc" },
    })

    const componentByName = new Map(
      components.map((component) => [component.name, component])
    )
    const { organizationId } = await prisma.site.findUniqueOrThrow({
      where: { id: seededSite.siteId },
      select: { organizationId: true },
    })

    for (const section of seededSite.sections) {
      const sectionFixture = siteFixture.sections.find(
        (candidate) => candidate.name === section.name
      )
      const artisanEmail = sectionFixture?.artisanEmails[0]
      const artisanId = artisanEmail
        ? emailToUserId.get(artisanEmail)
        : undefined

      if (!artisanId) {
        continue
      }

      for (const cell of section.cells) {
        const seedBase = cell.cellId.length
        const referenceScores = getInspectionScoresForCell(
          seededSite.slug,
          cell.cellNumber,
          seedBase
        )
        const dates = biweeklyMondays(
          siteFixture.inspectionsPerCell,
          latestMonday
        )

        for (const [dateIndex, inspectionDate] of dates.entries()) {
          const isLatest = dateIndex === dates.length - 1
          const status = isLatest ? "DRAFT" : "SUBMITTED"

          const existing = await prisma.inspection.findFirst({
            where: {
              cellId: cell.cellId,
              artisanId,
              inspectionDate,
            },
          })

          const inspection =
            existing ??
            (await prisma.inspection.create({
              data: {
                cellId: cell.cellId,
                artisanId,
                organizationId,
                inspectionDate,
                status,
              },
            }))

          if (existing && existing.status !== status) {
            await prisma.inspection.update({
              where: { id: inspection.id },
              data: { status },
            })
          }

          if (status === "SUBMITTED") {
            const isMostRecentSubmitted = dateIndex === dates.length - 2

            for (const [
              componentIndex,
              componentName,
            ] of DEFAULT_COMPONENT_TEMPLATE_NAMES.entries()) {
              const component = componentByName.get(componentName)
              if (!component) {
                continue
              }

              const baseScore = referenceScores[componentName] ?? 5
              const score = isMostRecentSubmitted
                ? baseScore
                : varyHistoricalScore(baseScore, componentIndex, dateIndex)
              const damageNotes = damageNoteForScore(
                score,
                seedBase + componentIndex
              )

              await prisma.inspectionItem.upsert({
                where: {
                  inspectionId_componentId: {
                    inspectionId: inspection.id,
                    componentId: component.id,
                  },
                },
                create: {
                  inspectionId: inspection.id,
                  componentId: component.id,
                  score,
                  damageNotes,
                },
                update: {
                  score,
                  damageNotes,
                },
              })

              if (withPhotos && score <= 2) {
                const uploaded = await seedComponentPhotoPair({
                  inspectionId: inspection.id,
                  componentId: component.id,
                  componentName,
                  organizationId,
                })
                if (uploaded) {
                  photoCount += 1
                }
              }
            }
          } else {
            const draftComponents = DEFAULT_COMPONENT_TEMPLATE_NAMES.slice(0, 6)

            for (const [
              componentIndex,
              componentName,
            ] of draftComponents.entries()) {
              const component = componentByName.get(componentName)
              if (!component) {
                continue
              }

              const baseScore = referenceScores[componentName] ?? 5
              const score = clampScore(
                baseScore + (componentIndex % 2 === 0 ? 0 : 1)
              )

              await prisma.inspectionItem.upsert({
                where: {
                  inspectionId_componentId: {
                    inspectionId: inspection.id,
                    componentId: component.id,
                  },
                },
                create: {
                  inspectionId: inspection.id,
                  componentId: component.id,
                  score,
                  damageNotes:
                    score <= 2
                      ? damageNoteForScore(score, seedBase + componentIndex)
                      : null,
                },
                update: {
                  score,
                },
              })
            }
          }

          inspectionCount += 1
        }
      }
    }
  }

  console.log(
    `Inspection seed: ${inspectionCount} inspections, ${photoCount} damage photo pairs across ${seededSites.length} sites.`
  )
  return inspectionCount
}

async function seedComponentPhotoPair(input: {
  inspectionId: string
  componentId: string
  componentName: string
  organizationId: string
}): Promise<boolean> {
  const manifest = getComponentPhotoManifest(input.componentName)
  if (!manifest) {
    return false
  }

  const existingPhoto = await prisma.inspectionPhoto.findFirst({
    where: {
      inspectionId: input.inspectionId,
      componentId: input.componentId,
    },
  })

  if (existingPhoto) {
    return false
  }

  const componentDir = path.join(
    getPlaceholderImagesRoot(),
    "components",
    manifest.slug
  )
  const beforePath = path.join(componentDir, manifest.before)
  const afterPath = path.join(componentDir, manifest.after)

  try {
    const beforeBytes = await readFile(beforePath)
    const storageKey = `inspections/${input.organizationId}/${input.inspectionId}/${input.componentId}/${randomUUID()}.jpg`

    await putObjectBytes({
      storageKey,
      body: beforeBytes,
      contentType: "image/jpeg",
    })

    let thumbnailKey: string | null = null

    try {
      const afterBytes = await readFile(afterPath)
      thumbnailKey = `inspections/${input.organizationId}/${input.inspectionId}/${input.componentId}/${randomUUID()}-after.jpg`
      await putObjectBytes({
        storageKey: thumbnailKey,
        body: afterBytes,
        contentType: "image/jpeg",
      })
    } catch {
      // After image optional per component folder.
    }

    await prisma.inspectionPhoto.create({
      data: {
        inspectionId: input.inspectionId,
        componentId: input.componentId,
        storageKey,
        thumbnailKey,
      },
    })

    return true
  } catch {
    return false
  }
}
