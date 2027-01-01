import { Router } from "express"

import { prisma } from "../lib/db"
import { getRequestAuthUser } from "../lib/auth-middleware"
import { getRequestOrgContext, requireOrgMember } from "../lib/org-context"
import { sendForbidden, sendNotFound, sendZodError } from "../lib/http"
import { readRouteParam } from "../lib/route-param"
import { serializeTimestamps } from "../lib/serialize"
import { assertSiteReadable, findOrgSite } from "../lib/site-access"
import { enqueueSendManagerAlert } from "../lib/jobs"
import { createBreakdownReportSchema } from "@repo/domain-inspections/schemas"
import { canFileBreakdown, parseAppRole } from "@repo/domain-users/services"

export const breakdownReportsRouter: Router = Router()

function serializeBreakdown(report: {
  id: string
  cellId: string
  componentId: string | null
  reportedById: string
  breakdownType: string
  description: string
  startedAt: Date
  endedAt: Date
  fitterName: string
  spareAvailability: string
  photoKeys: string[]
  createdAt: Date
  updatedAt: Date
}) {
  return {
    id: report.id,
    cellId: report.cellId,
    componentId: report.componentId,
    reportedById: report.reportedById,
    breakdownType: report.breakdownType,
    description: report.description,
    startedAt: report.startedAt.toISOString(),
    endedAt: report.endedAt.toISOString(),
    fitterName: report.fitterName,
    spareAvailability: report.spareAvailability,
    photoKeys: report.photoKeys,
    ...serializeTimestamps(report),
  }
}

async function loadScopedReport(input: {
  reportId: string
  organizationId: string
  userId: string
  appRole: ReturnType<typeof parseAppRole>
}) {
  const report = await prisma.breakdownReport.findUnique({
    where: { id: input.reportId },
    include: { cell: { include: { section: true } } },
  })

  if (!report) {
    return null
  }

  const site = await findOrgSite(
    input.organizationId,
    report.cell.section.siteId
  )
  if (!site) {
    return null
  }

  const canRead = await assertSiteReadable({
    appRole: input.appRole,
    userId: input.userId,
    siteId: site.id,
  })

  if (!canRead) {
    return "forbidden" as const
  }

  return report
}

breakdownReportsRouter.post(
  "/api/breakdown-reports",
  ...requireOrgMember,
  async (request, response) => {
    const parsed = createBreakdownReportSchema.safeParse(request.body)
    const authUser = getRequestAuthUser(request)
    const orgContext = getRequestOrgContext(request)
    const appRole = parseAppRole(authUser?.appRole)

    if (!parsed.success) {
      sendZodError(response, parsed.error)
      return
    }

    if (!authUser || !orgContext || !canFileBreakdown(appRole)) {
      sendForbidden(response)
      return
    }

    const cell = await prisma.flotationCell.findUnique({
      where: { id: parsed.data.cellId },
      include: { section: true },
    })

    if (!cell) {
      sendNotFound(response, "Cell not found")
      return
    }

    const site = await findOrgSite(
      orgContext.organizationId,
      cell.section.siteId
    )
    if (!site) {
      sendNotFound(response, "Cell not found")
      return
    }

    const canRead = await assertSiteReadable({
      appRole,
      userId: authUser.id,
      siteId: site.id,
    })

    if (!canRead) {
      sendForbidden(response, "Not assigned to this site")
      return
    }

    const report = await prisma.breakdownReport.create({
      data: {
        cellId: parsed.data.cellId,
        componentId: parsed.data.componentId,
        reportedById: authUser.id,
        breakdownType: parsed.data.breakdownType,
        description: parsed.data.description,
        startedAt: new Date(parsed.data.startedAt),
        endedAt: new Date(parsed.data.endedAt),
        fitterName: parsed.data.fitterName,
        spareAvailability: parsed.data.spareAvailability,
        photoKeys: parsed.data.photoKeys ?? [],
      },
    })

    await enqueueSendManagerAlert({ breakdownReportId: report.id })
    response.status(201).json({ report: serializeBreakdown(report) })
  }
)

breakdownReportsRouter.get(
  "/api/breakdown-reports/:id",
  ...requireOrgMember,
  async (request, response) => {
    const reportId = readRouteParam(request.params.id)
    const authUser = getRequestAuthUser(request)
    const orgContext = getRequestOrgContext(request)

    if (!reportId || !authUser || !orgContext) {
      sendForbidden(response)
      return
    }

    const report = await loadScopedReport({
      reportId,
      organizationId: orgContext.organizationId,
      userId: authUser.id,
      appRole: parseAppRole(authUser.appRole),
    })

    if (report === "forbidden") {
      sendForbidden(response, "Not assigned to this site")
      return
    }

    if (!report) {
      sendNotFound(response, "Report not found")
      return
    }

    response.json({ report: serializeBreakdown(report) })
  }
)
