import { prisma } from "./db"
import {
  UserWorkItemDto,
  UserWorkQueryValues,
} from "@repo/domain-users/schemas"

type WorkRow = UserWorkItemDto & { sortDate: Date }

function matchesSearch(item: UserWorkItemDto, search: string): boolean {
  const normalizedSearch = search.trim().toLowerCase()

  if (normalizedSearch.length === 0) {
    return true
  }

  return (
    item.siteName.toLowerCase().includes(normalizedSearch) ||
    item.cellNumber.toLowerCase().includes(normalizedSearch)
  )
}

function breakdownStatus(): string {
  return "FILED"
}

export async function listUserWorkItems(
  userId: string,
  query: UserWorkQueryValues
): Promise<{
  items: UserWorkItemDto[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}> {
  const { search, type, status, page, pageSize } = query
  const rows: WorkRow[] = []

  if (type === "all" || type === "inspection") {
    const inspections = await prisma.inspection.findMany({
      where: { artisanId: userId },
      include: {
        cell: {
          include: {
            section: {
              include: {
                site: { select: { id: true, name: true } },
              },
            },
          },
        },
      },
      orderBy: { inspectionDate: "desc" },
    })

    for (const inspection of inspections) {
      if (status !== "all" && inspection.status !== status) {
        continue
      }

      rows.push({
        id: inspection.id,
        type: "inspection",
        date: inspection.inspectionDate.toISOString(),
        siteId: inspection.cell.section.site.id,
        siteName: inspection.cell.section.site.name,
        cellId: inspection.cell.id,
        cellNumber: inspection.cell.cellNumber,
        status: inspection.status,
        sortDate: inspection.inspectionDate,
      })
    }
  }

  if (type === "all" || type === "breakdown") {
    const breakdownReports = await prisma.breakdownReport.findMany({
      where: { reportedById: userId },
      include: {
        cell: {
          include: {
            section: {
              include: {
                site: { select: { id: true, name: true } },
              },
            },
          },
        },
      },
      orderBy: { startedAt: "desc" },
    })

    for (const report of breakdownReports) {
      const reportStatus = breakdownStatus()

      if (status !== "all" && status !== reportStatus) {
        continue
      }

      rows.push({
        id: report.id,
        type: "breakdown",
        date: report.startedAt.toISOString(),
        siteId: report.cell.section.site.id,
        siteName: report.cell.section.site.name,
        cellId: report.cell.id,
        cellNumber: report.cell.cellNumber,
        status: reportStatus,
        sortDate: report.startedAt,
      })
    }
  }

  const filteredRows = search
    ? rows.filter((row) => matchesSearch(row, search))
    : rows

  filteredRows.sort(
    (left, right) => right.sortDate.getTime() - left.sortDate.getTime()
  )

  const total = filteredRows.length
  const totalPages = Math.ceil(total / pageSize)
  const offset = (page - 1) * pageSize
  const pageRows = filteredRows.slice(offset, offset + pageSize).map((row) => ({
    id: row.id,
    type: row.type,
    date: row.date,
    siteId: row.siteId,
    siteName: row.siteName,
    cellId: row.cellId,
    cellNumber: row.cellNumber,
    status: row.status,
  }))

  return {
    items: pageRows,
    pagination: {
      page,
      pageSize,
      total,
      totalPages,
    },
  }
}
