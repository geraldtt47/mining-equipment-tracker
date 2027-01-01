import { z } from "zod"

import { prisma } from "./db"
import {
  enqueueProcessInspectionImage,
  enqueueSendManagerAlert,
  enqueueGenerateEmbedding,
} from "./jobs"
import { isAiEnabled } from "./ai-settings"
import {
  inspectionPhotoPhaseSchema,
  inspectionScoreSchema,
  inspectionStatusSchema,
} from "@repo/domain-inspections/schemas"
import { validateInspectionSubmission } from "@repo/domain-inspections/services"
import {
  canCaptureInspection,
  parseAppRole,
  parseOrganizationMetadata,
} from "@repo/domain-users/services"

export const powerSyncCrudSchema = z.object({
  crud: z.array(
    z.object({
      op: z.enum(["PUT", "PATCH", "DELETE"]),
      type: z.string(),
      id: z.string(),
      opData: z.record(z.string(), z.unknown()).nullable().optional(),
    })
  ),
})

function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined
}

function asNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value
  }

  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) {
      return parsed
    }
  }

  return undefined
}

async function assertCellInOrg(organizationId: string, cellId: string) {
  const cell = await prisma.flotationCell.findUnique({
    where: { id: cellId },
    include: { section: true },
  })

  if (!cell) {
    throw new Error("Cell not found")
  }

  const site = await prisma.site.findFirst({
    where: { id: cell.section.siteId, organizationId },
  })

  if (!site) {
    throw new Error("Cell not found")
  }

  return { cell, siteId: site.id }
}

async function loadInspectionOrThrow(tx: Tx, inspectionId: string) {
  const inspection = await tx.inspection.findUnique({
    where: { id: inspectionId },
    include: {
      items: true,
      photos: true,
      cell: { include: { section: true } },
    },
  })

  if (!inspection) {
    throw new Error("Inspection not found")
  }

  return inspection
}

export async function applyPowerSyncCrud(input: {
  userId: string
  appRole: ReturnType<typeof parseAppRole>
  organizationId: string
  crud: z.infer<typeof powerSyncCrudSchema>["crud"]
}): Promise<{ applied: number; errors: string[] }> {
  const errors: string[] = []
  let applied = 0

  if (!canCaptureInspection(input.appRole) && input.crud.length > 0) {
    return { applied: 0, errors: ["Insufficient role to upload inspections"] }
  }

  await prisma.$transaction(async (tx) => {
    const sortedCrud = sortPowerSyncCrudOperations(input.crud)

    for (const operation of sortedCrud) {
      try {
        if (operation.type === "inspections") {
          await applyInspectionOp(tx, input, operation)
        } else if (operation.type === "inspection_items") {
          await applyItemOp(tx, input, operation)
        } else if (operation.type === "inspection_photos") {
          await applyPhotoOp(tx, input, operation)
        } else {
          throw new Error(`Unsupported table ${operation.type}`)
        }
        applied += 1
      } catch (error) {
        const message = error instanceof Error ? error.message : "Upload failed"
        errors.push(`${operation.type}:${operation.id}: ${message}`)
      }
    }
  })

  return { applied, errors }
}

type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0]
type CrudOp = z.infer<typeof powerSyncCrudSchema>["crud"][number]
type UploadActor = {
  userId: string
  appRole: ReturnType<typeof parseAppRole>
  organizationId: string
}

const POWER_SYNC_TABLE_ORDER: Record<string, number> = {
  inspections: 0,
  inspection_items: 1,
  inspection_photos: 2,
}

const POWER_SYNC_SUBMIT_BATCH_ORDER: Record<string, number> = {
  inspection_items: 0,
  inspection_photos: 1,
  inspections: 2,
}

function batchIncludesSubmitWithChildRows(
  crud: z.infer<typeof powerSyncCrudSchema>["crud"]
): boolean {
  const hasSubmitHeader = crud.some(
    (operation) =>
      operation.type === "inspections" &&
      asString(operation.opData?.status) === "SUBMITTED"
  )
  const hasChildRows = crud.some(
    (operation) =>
      operation.type === "inspection_items" ||
      operation.type === "inspection_photos"
  )

  return hasSubmitHeader && hasChildRows
}

export function sortPowerSyncCrudOperations(
  crud: z.infer<typeof powerSyncCrudSchema>["crud"]
): z.infer<typeof powerSyncCrudSchema>["crud"] {
  const tableOrder = batchIncludesSubmitWithChildRows(crud)
    ? POWER_SYNC_SUBMIT_BATCH_ORDER
    : POWER_SYNC_TABLE_ORDER

  return [...crud].sort((left, right) => {
    const leftOrder = tableOrder[left.type] ?? 99
    const rightOrder = tableOrder[right.type] ?? 99
    return leftOrder - rightOrder
  })
}

async function applyInspectionOp(
  tx: Tx,
  actor: UploadActor,
  operation: CrudOp
) {
  const existing = await tx.inspection.findUnique({
    where: { id: operation.id },
    include: { items: true, photos: true },
  })

  if (operation.op === "DELETE") {
    if (!existing) {
      return
    }
    if (existing.status === "SUBMITTED") {
      throw new Error("Submitted inspections cannot be deleted")
    }
    if (existing.artisanId !== actor.userId) {
      throw new Error("Cannot delete another artisan's draft")
    }
    await tx.inspection.delete({ where: { id: existing.id } })
    return
  }

  const data = operation.opData ?? {}
  const cellId = asString(data.cell_id) ?? existing?.cellId
  if (!cellId) {
    throw new Error("cell_id is required")
  }

  await assertCellInOrg(actor.organizationId, cellId)

  const statusParse = inspectionStatusSchema.safeParse(
    asString(data.status) ?? existing?.status ?? "DRAFT"
  )
  if (!statusParse.success) {
    throw new Error("Invalid inspection status")
  }

  if (existing?.status === "SUBMITTED") {
    throw new Error("Submitted inspections are immutable")
  }

  if (existing && existing.artisanId !== actor.userId) {
    throw new Error("Cannot mutate another artisan's inspection")
  }

  const inspectionDateRaw = asString(data.inspection_date)
  const inspectionDate = inspectionDateRaw
    ? new Date(inspectionDateRaw)
    : (existing?.inspectionDate ?? new Date())

  if (statusParse.data === "SUBMITTED") {
    const draftForValidation = existing ?? {
      items: [],
      photos: [],
    }
    const items = (
      await tx.inspectionItem.findMany({
        where: { inspectionId: operation.id },
      })
    ).map((item) => ({
      componentId: item.componentId,
      score: item.score,
      damageNotes: item.damageNotes,
    }))
    const photos = (
      await tx.inspectionPhoto.findMany({
        where: { inspectionId: operation.id },
      })
    ).map((photo) => ({
      componentId: photo.componentId,
      phase: photo.phase,
      storageKey: photo.storageKey,
    }))
    const cell = await tx.flotationCell.findUnique({
      where: { id: cellId },
      include: { section: true },
    })
    const required = cell
      ? await tx.componentTemplate.findMany({
          where: { siteId: cell.section.siteId },
          select: { id: true },
        })
      : []
    const organization = await tx.organization.findUnique({
      where: { id: actor.organizationId },
      select: { metadata: true },
    })
    const evidenceRequirements = parseOrganizationMetadata(
      organization?.metadata
    ).inspectionEvidence

    const issues = validateInspectionSubmission({
      items:
        items.length > 0
          ? items
          : draftForValidation.items.map((item) => ({
              componentId: item.componentId,
              score: item.score,
              damageNotes: item.damageNotes,
            })),
      photos:
        photos.length > 0
          ? photos
          : draftForValidation.photos.map((photo) => ({
              componentId: photo.componentId,
              phase: photo.phase,
              storageKey: photo.storageKey,
            })),
      requiredComponentIds: required.map((component) => component.id),
      evidenceRequirements,
    })
    if (issues.length > 0) {
      throw new Error(issues[0]?.message ?? "Inspection is not ready to submit")
    }
  }

  if (!existing) {
    const otherDraft = await tx.inspection.findFirst({
      where: {
        artisanId: actor.userId,
        cellId,
        status: "DRAFT",
        NOT: { id: operation.id },
      },
    })

    if (otherDraft) {
      // Client may have created a new local draft id after clearing site data while an
      // older server draft still exists. Drop the stale row so ids stay aligned.
      await tx.inspectionPhoto.deleteMany({
        where: { inspectionId: otherDraft.id },
      })
      await tx.inspectionItem.deleteMany({
        where: { inspectionId: otherDraft.id },
      })
      await tx.inspection.delete({ where: { id: otherDraft.id } })
    }

    await tx.inspection.create({
      data: {
        id: operation.id,
        cellId,
        artisanId: actor.userId,
        organizationId: actor.organizationId,
        inspectionDate,
        status: statusParse.data,
      },
    })
  } else {
    await tx.inspection.update({
      where: { id: existing.id },
      data: {
        inspectionDate,
        status: statusParse.data,
      },
    })
  }

  if (statusParse.data === "SUBMITTED") {
    await enqueueSendManagerAlert({ inspectionId: operation.id })
    if (await isAiEnabled(actor.organizationId)) {
      await enqueueGenerateEmbedding({ inspectionId: operation.id })
    }
  }
}

async function applyItemOp(tx: Tx, actor: UploadActor, operation: CrudOp) {
  const existing = await tx.inspectionItem.findUnique({
    where: { id: operation.id },
    include: { inspection: true },
  })

  if (operation.op === "DELETE") {
    if (!existing) {
      return
    }
    if (existing.inspection.status === "SUBMITTED") {
      throw new Error("Submitted inspections are immutable")
    }
    if (existing.inspection.artisanId !== actor.userId) {
      throw new Error("Cannot mutate another artisan's inspection")
    }
    await tx.inspectionItem.delete({ where: { id: existing.id } })
    return
  }

  const data = operation.opData ?? {}
  const inspectionId = asString(data.inspection_id) ?? existing?.inspectionId
  const componentId = asString(data.component_id) ?? existing?.componentId

  // A local rebuild can insert a new item id for a component the server
  // already has. Updating that existing row keeps the score; inserting the
  // new id hits the (inspection, component) unique key and rolls the upload back.
  const existingForComponent =
    existing || !inspectionId || !componentId
      ? null
      : await tx.inspectionItem.findUnique({
          where: {
            inspectionId_componentId: { inspectionId, componentId },
          },
          include: { inspection: true },
        })
  const targetItem = existing ?? existingForComponent
  const score = inspectionScoreSchema.parse(
    asNumber(data.score) ?? targetItem?.score ?? 0
  )
  const damageNotes =
    data.damage_notes === null
      ? null
      : (asString(data.damage_notes) ?? targetItem?.damageNotes ?? null)

  if (!inspectionId || !componentId) {
    throw new Error("inspection_id and component_id are required")
  }

  const inspection = targetItem
    ? targetItem.inspection
    : await loadInspectionOrThrow(tx, inspectionId)
  if (inspection.status === "SUBMITTED") {
    throw new Error("Submitted inspections are immutable")
  }
  if (inspection.artisanId !== actor.userId) {
    throw new Error("Cannot mutate another artisan's inspection")
  }

  if (targetItem) {
    await tx.inspectionItem.update({
      where: { id: targetItem.id },
      data: {
        score,
        damageNotes,
        componentId,
      },
    })
    return
  }

  await tx.inspectionItem.create({
    data: {
      id: operation.id,
      inspectionId,
      componentId,
      score,
      damageNotes,
    },
  })
}

async function applyPhotoOp(tx: Tx, actor: UploadActor, operation: CrudOp) {
  const existing = await tx.inspectionPhoto.findUnique({
    where: { id: operation.id },
    include: { inspection: true },
  })

  if (operation.op === "DELETE") {
    if (!existing) {
      return
    }
    if (existing.inspection.status === "SUBMITTED") {
      throw new Error("Submitted inspections are immutable")
    }
    if (existing.inspection.artisanId !== actor.userId) {
      throw new Error("Cannot mutate another artisan's inspection")
    }
    await tx.inspectionPhoto.delete({ where: { id: existing.id } })
    return
  }

  const data = operation.opData ?? {}
  const inspectionId = asString(data.inspection_id) ?? existing?.inspectionId
  const componentId = asString(data.component_id) ?? existing?.componentId
  const storageKey =
    typeof data.storage_key === "string"
      ? data.storage_key
      : (existing?.storageKey ?? "")
  const thumbnailKey =
    data.thumbnail_key === null
      ? null
      : (asString(data.thumbnail_key) ?? existing?.thumbnailKey ?? null)
  const phaseParse = inspectionPhotoPhaseSchema.safeParse(
    asString(data.phase) ?? existing?.phase ?? "BEFORE"
  )
  if (!phaseParse.success) {
    throw new Error("Invalid photo phase")
  }

  if (!inspectionId || !componentId) {
    throw new Error("inspection_id and component_id are required")
  }

  const inspection = await loadInspectionOrThrow(tx, inspectionId)
  if (inspection.status === "SUBMITTED") {
    throw new Error("Submitted inspections are immutable")
  }
  if (inspection.artisanId !== actor.userId) {
    throw new Error("Cannot mutate another artisan's inspection")
  }

  await tx.inspectionPhoto.upsert({
    where: { id: operation.id },
    create: {
      id: operation.id,
      inspectionId,
      componentId,
      phase: phaseParse.data,
      storageKey,
      thumbnailKey,
    },
    update: {
      storageKey,
      thumbnailKey,
      componentId,
      phase: phaseParse.data,
    },
  })

  if (storageKey.length > 0) {
    await enqueueProcessInspectionImage({ photoId: operation.id })
  }
}
