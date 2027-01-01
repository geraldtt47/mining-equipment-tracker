import { createTool } from "@mastra/core/tools"
import { z } from "zod"

import { prisma } from "../../lib/db"

export type SqlAggregatesContext = {
  organizationId: string
  dateFrom?: string
  dateTo?: string
  sectionId?: string
}

export const sqlAggregatesInputSchema = z.object({
  metric: z.enum([
    "section_counts",
    "critical_count",
    "component_wear",
    "site_roster",
    "cell_inspector",
    "last_submitted_inspections",
  ]),
  siteName: z.string().optional(),
  siteSlug: z.string().optional(),
  cellNumber: z.string().optional(),
})

export type SqlAggregatesInput = z.infer<typeof sqlAggregatesInputSchema>

function buildDateFilters(context: SqlAggregatesContext): {
  dateFrom: Date | null
  dateTo: Date | null
} {
  return {
    dateFrom: context.dateFrom ? new Date(context.dateFrom) : null,
    dateTo: context.dateTo ? new Date(context.dateTo) : null,
  }
}

function buildSiteFilter(input: SqlAggregatesInput): {
  name?: { contains: string; mode: "insensitive" }
  slug?: string
} {
  const siteFilter: {
    name?: { contains: string; mode: "insensitive" }
    slug?: string
  } = {}

  if (input.siteSlug) {
    siteFilter.slug = input.siteSlug
  } else if (input.siteName) {
    siteFilter.name = { contains: input.siteName, mode: "insensitive" }
  }

  return siteFilter
}

export async function executeSiteRosterMetric(
  organizationId: string,
  input: SqlAggregatesInput
) {
  const sites = await prisma.site.findMany({
    where: {
      organizationId,
      archivedAt: null,
      ...buildSiteFilter(input),
    },
    include: {
      sections: {
        orderBy: { sortOrder: "asc" },
        include: {
          cells: { orderBy: { cellNumber: "asc" } },
          assignments: {
            where: { cellId: null },
            include: { user: { select: { id: true, name: true, email: true, appRole: true } } },
          },
        },
      },
      assignments: {
        where: { sectionId: null, cellId: null },
        include: { user: { select: { id: true, name: true, email: true, appRole: true } } },
      },
    },
    orderBy: { name: "asc" },
  })

  return {
    metric: input.metric,
    sites: sites.map((site) => {
      const managerAssignment = site.assignments.find(
        (assignment) => assignment.user.appRole === "MANAGER"
      )

      return {
        siteName: site.name,
        siteSlug: site.slug,
        manager: managerAssignment
          ? {
              name: managerAssignment.user.name,
              email: managerAssignment.user.email,
            }
          : null,
        sections: site.sections.map((section) => {
          const artisans = section.assignments
            .filter((assignment) => assignment.user.appRole === "ARTISAN")
            .map((assignment) => ({
              name: assignment.user.name,
              email: assignment.user.email,
            }))
          const primaryInspector = artisans[0] ?? null

          return {
            sectionName: section.name,
            artisans,
            primaryInspector,
            cellNumbers: section.cells.map((cell) => cell.cellNumber),
          }
        }),
      }
    }),
  }
}

export async function executeCellInspectorMetric(
  organizationId: string,
  input: SqlAggregatesInput
) {
  if (!input.cellNumber) {
    return {
      metric: input.metric,
      error: "cellNumber is required for cell_inspector",
      cells: [],
    }
  }

  const cells = await prisma.flotationCell.findMany({
    where: {
      cellNumber: input.cellNumber,
      section: {
        site: {
          organizationId,
          ...buildSiteFilter(input),
        },
      },
    },
    include: {
      section: {
        include: {
          site: true,
          assignments: {
            where: { cellId: null },
            include: { user: { select: { id: true, name: true, email: true, appRole: true } } },
          },
        },
      },
      assignments: {
        include: { user: { select: { id: true, name: true, email: true, appRole: true } } },
      },
    },
  })

  return {
    metric: input.metric,
    cells: cells.map((cell) => {
      const cellInspector = cell.assignments.find(
        (assignment) => assignment.user.appRole === "ARTISAN"
      )
      const sectionInspector = cell.section.assignments.find(
        (assignment) => assignment.user.appRole === "ARTISAN"
      )
      const inspector = cellInspector ?? sectionInspector

      return {
        cellNumber: cell.cellNumber,
        cellType: cell.cellType,
        sectionName: cell.section.name,
        siteName: cell.section.site.name,
        siteSlug: cell.section.site.slug,
        inspector: inspector
          ? {
              name: inspector.user.name,
              email: inspector.user.email,
              assignmentScope: cellInspector ? "cell" : "section",
            }
          : null,
      }
    }),
  }
}

export async function executeLastSubmittedInspectionsMetric(
  organizationId: string,
  input: SqlAggregatesInput
) {
  const cells = await prisma.flotationCell.findMany({
    where: {
      ...(input.cellNumber ? { cellNumber: input.cellNumber } : {}),
      section: {
        site: {
          organizationId,
          ...buildSiteFilter(input),
        },
        ...(input.cellNumber ? {} : {}),
      },
    },
    include: {
      section: { include: { site: true } },
      inspections: {
        where: { status: "SUBMITTED" },
        orderBy: { inspectionDate: "desc" },
        take: 1,
        include: { artisan: { select: { name: true, email: true } } },
      },
    },
    orderBy: [{ section: { site: { name: "asc" } } }, { cellNumber: "asc" }],
  })

  const grouped = new Map<
    string,
    {
      siteName: string
      siteSlug: string
      sectionName: string
      cellNumber: string
      lastSubmittedDate: string | null
      inspector: { name: string; email: string } | null
    }
  >()

  for (const cell of cells) {
    const latestInspection = cell.inspections[0]
    const key = `${cell.section.site.slug}:${cell.section.name}:${cell.cellNumber}`

    grouped.set(key, {
      siteName: cell.section.site.name,
      siteSlug: cell.section.site.slug,
      sectionName: cell.section.name,
      cellNumber: cell.cellNumber,
      lastSubmittedDate: latestInspection
        ? latestInspection.inspectionDate.toISOString().slice(0, 10)
        : null,
      inspector: latestInspection
        ? {
            name: latestInspection.artisan.name,
            email: latestInspection.artisan.email,
          }
        : null,
    })
  }

  return {
    metric: input.metric,
    inspections: [...grouped.values()],
  }
}

export function createSqlAggregatesTool(context: SqlAggregatesContext) {
  return createTool({
    id: "sql_aggregates",
    description:
      "Query organization data: inspection counts, critical scores, component wear, site personnel rosters, cell inspectors, and last submitted inspection dates.",
    inputSchema: sqlAggregatesInputSchema,
    execute: async (input) => {
      const { dateFrom, dateTo } = buildDateFilters(context)

      if (input.metric === "site_roster") {
        return executeSiteRosterMetric(context.organizationId, input)
      }

      if (input.metric === "cell_inspector") {
        return executeCellInspectorMetric(context.organizationId, input)
      }

      if (input.metric === "last_submitted_inspections") {
        return executeLastSubmittedInspectionsMetric(context.organizationId, input)
      }

      if (input.metric === "section_counts") {
        const rows = await prisma.inspection.findMany({
          where: {
            status: "SUBMITTED",
            cell: {
              section: {
                site: { organizationId: context.organizationId },
                ...(context.sectionId ? { id: context.sectionId } : {}),
              },
            },
            ...(dateFrom || dateTo
              ? {
                  inspectionDate: {
                    ...(dateFrom ? { gte: dateFrom } : {}),
                    ...(dateTo ? { lte: dateTo } : {}),
                  },
                }
              : {}),
          },
          select: {
            cell: {
              select: {
                section: { select: { name: true } },
              },
            },
          },
        })

        const counts = new Map<string, number>()
        for (const row of rows) {
          const sectionName = row.cell.section.name
          counts.set(sectionName, (counts.get(sectionName) ?? 0) + 1)
        }

        return {
          metric: input.metric,
          sections: [...counts.entries()].map(([sectionName, count]) => ({
            sectionName,
            count,
          })),
        }
      }

      if (input.metric === "critical_count") {
        const count = await prisma.inspectionItem.count({
          where: {
            score: { lte: 2 },
            inspection: {
              status: "SUBMITTED",
              cell: {
                section: {
                  site: { organizationId: context.organizationId },
                  ...(context.sectionId ? { id: context.sectionId } : {}),
                },
              },
              ...(dateFrom || dateTo
                ? {
                    inspectionDate: {
                      ...(dateFrom ? { gte: dateFrom } : {}),
                      ...(dateTo ? { lte: dateTo } : {}),
                    },
                  }
                : {}),
            },
          },
        })

        return { metric: input.metric, criticalItemCount: count }
      }

      const items = await prisma.inspectionItem.findMany({
        where: {
          inspection: {
            status: "SUBMITTED",
            cell: {
              section: {
                site: { organizationId: context.organizationId },
                ...(context.sectionId ? { id: context.sectionId } : {}),
              },
            },
            ...(dateFrom || dateTo
              ? {
                  inspectionDate: {
                    ...(dateFrom ? { gte: dateFrom } : {}),
                    ...(dateTo ? { lte: dateTo } : {}),
                  },
                }
              : {}),
          },
        },
        select: {
          score: true,
          component: { select: { name: true } },
        },
      })

      const wear = new Map<string, { total: number; critical: number }>()
      for (const item of items) {
        const existing = wear.get(item.component.name) ?? { total: 0, critical: 0 }
        existing.total += 1
        if (item.score <= 2) {
          existing.critical += 1
        }
        wear.set(item.component.name, existing)
      }

      return {
        metric: input.metric,
        components: [...wear.entries()].map(([componentName, stats]) => ({
          componentName,
          ...stats,
        })),
      }
    },
  })
}
