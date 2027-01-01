import { createElement } from "react"
import { sendMail } from "@repo/auth"
import {
  BreakdownAlertEmail,
  InspectionAlertEmail,
  renderEmail,
  renderEmailPlainText,
} from "@repo/email"

import { prisma } from "../lib/db"
import {
  shouldSendBreakdownAlert,
  shouldSendInspectionAlert,
} from "@repo/domain-users/services"

function dashboardLink(): string {
  const origin = process.env.CLIENT_ORIGIN ?? "http://localhost:5173"
  return `${origin.replace(/\/$/, "")}/manager/dashboard`
}

async function managerRecipientEmails(
  organizationId: string
): Promise<string[]> {
  const users = await prisma.user.findMany({
    where: {
      appRole: { in: ["ADMIN", "MANAGER"] },
      archivedAt: null,
      banned: false,
      members: { some: { organizationId } },
    },
    select: { email: true },
  })

  return users.map((user) => user.email).filter((email) => email.length > 0)
}

export async function sendManagerAlert(payload: {
  inspectionId?: string
  breakdownReportId?: string
}): Promise<void> {
  if (payload.inspectionId) {
    await sendInspectionAlert(payload.inspectionId)
    return
  }

  if (payload.breakdownReportId) {
    await sendBreakdownAlert(payload.breakdownReportId)
  }
}

async function sendInspectionAlert(inspectionId: string): Promise<void> {
  const inspection = await prisma.inspection.findUnique({
    where: { id: inspectionId },
    include: {
      artisan: true,
      items: { include: { component: true } },
      cell: { include: { section: { include: { site: true } } } },
    },
  })

  if (!inspection || inspection.status !== "SUBMITTED") {
    return
  }

  const {
    cell: {
      section: { site },
    },
  } = inspection
  const settings = await prisma.siteNotificationSetting.findUnique({
    where: { siteId: site.id },
  })

  if (
    !settings ||
    !shouldSendInspectionAlert(
      settings,
      inspection.items.map((item) => item.score)
    )
  ) {
    return
  }

  const [criticalItem] = [...inspection.items].sort(
    (left, right) => left.score - right.score
  )
  const recipients = await managerRecipientEmails(site.organizationId)

  if (recipients.length === 0 || !criticalItem) {
    return
  }

  const emailProps = {
    cellNumber: inspection.cell.cellNumber,
    sectionName: inspection.cell.section.name,
    componentName: criticalItem.component.name,
    score: criticalItem.score,
    inspectionDate: inspection.inspectionDate.toISOString().slice(0, 10),
    artisanName: inspection.artisan.name,
    dashboardLink: dashboardLink(),
  }
  const html = await renderEmail(
    createElement(InspectionAlertEmail, emailProps)
  )
  const text = await renderEmailPlainText(
    createElement(InspectionAlertEmail, emailProps)
  )

  await Promise.all(
    recipients.map((to) =>
      sendMail({
        to,
        subject: `Inspection alert: ${inspection.cell.cellNumber}`,
        html,
        text,
      })
    )
  )
}

async function sendBreakdownAlert(breakdownReportId: string): Promise<void> {
  const report = await prisma.breakdownReport.findUnique({
    where: { id: breakdownReportId },
    include: {
      reportedBy: true,
      cell: { include: { section: { include: { site: true } } } },
    },
  })

  if (!report) {
    return
  }

  const {
    cell: {
      section: { site },
    },
  } = report
  const settings = await prisma.siteNotificationSetting.findUnique({
    where: { siteId: site.id },
  })

  if (!settings || !shouldSendBreakdownAlert(settings)) {
    return
  }

  const recipients = await managerRecipientEmails(site.organizationId)

  if (recipients.length === 0) {
    return
  }

  const emailProps = {
    cellNumber: report.cell.cellNumber,
    sectionName: report.cell.section.name,
    breakdownType: report.breakdownType,
    description: report.description,
    startTime: report.startedAt.toISOString(),
    endTime: report.endedAt.toISOString(),
    fitterArtisan: report.fitterName,
    reportedBy: report.reportedBy.name,
    dashboardLink: dashboardLink(),
  }
  const html = await renderEmail(createElement(BreakdownAlertEmail, emailProps))
  const text = await renderEmailPlainText(
    createElement(BreakdownAlertEmail, emailProps)
  )

  await Promise.all(
    recipients.map((to) =>
      sendMail({
        to,
        subject: `Breakdown alert: ${report.cell.cellNumber}`,
        html,
        text,
      })
    )
  )
}
