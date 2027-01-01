import { Router } from "express"
import { prisma } from "../lib/db"
import {
  assertSiteReadable,
  findOrgSite,
  userAssignedSiteIds,
} from "../lib/site-access"

import { getRequestAuthUser } from "../lib/auth-middleware"
import { getRequestOrgContext, requireOrgMember } from "../lib/org-context"
import {
  sendForbidden,
  sendNotFound,
  sendZodError,
  sendConflict,
} from "../lib/http"
import { readRouteParam } from "../lib/route-param"
import { serializeTimestamps } from "../lib/serialize"
import { writeAuditLog } from "../lib/write-audit-log"
import {
  createSiteSchema,
  sitesRegistryQuerySchema,
  slugifySiteName,
  updateSiteSchema,
  DEFAULT_COMPONENT_TEMPLATE_NAMES,
} from "@repo/domain-hierarchy/schemas"
import {
  canCreateSite,
  canDeleteSite,
  canMutateHierarchy,
  parseAppRole,
} from "@repo/domain-users/services"

export const sitesRouter: Router = Router({ mergeParams: true })

type SiteWhereInput = NonNullable<
  Parameters<typeof prisma.site.findMany>[0]
>["where"]

function serializeSite(site: {
  id: string
  name: string
  slug: string
  organizationId: string
  archivedAt: Date | null
  createdAt: Date
  updatedAt: Date
}) {
  return {
    id: site.id,
    name: site.name,
    slug: site.slug,
    organizationId: site.organizationId,
    archivedAt: site.archivedAt?.toISOString() ?? null,
    ...serializeTimestamps(site),
  }
}

function resolveActorName(
  name: string | null | undefined,
  email: string
): string {
  if (name && name.trim().length > 0) {
    return name.trim()
  }

  return email.split("@")[0]?.replaceAll(".", " ") ?? email
}

function buildRegistryWhere(input: {
  organizationId: string
  appRole: ReturnType<typeof parseAppRole>
  assignedSiteIds: string[]
  status: "all" | "active" | "archived"
  search?: string
}): SiteWhereInput {
  const where: SiteWhereInput = {
    organizationId: input.organizationId,
  }

  if (input.appRole === "MANAGER") {
    where.id = { in: input.assignedSiteIds }
    where.archivedAt = null
  } else if (input.status === "active") {
    where.archivedAt = null
  } else if (input.status === "archived") {
    where.archivedAt = { not: null }
  }

  if (input.search && input.search.length > 0) {
    where.OR = [
      { name: { contains: input.search, mode: "insensitive" } },
      { slug: { contains: input.search, mode: "insensitive" } },
    ]
  }

  return where
}

sitesRouter.get("/registry", ...requireOrgMember, async (request, response) => {
  const orgContext = getRequestOrgContext(request)
  const authUser = getRequestAuthUser(request)
  const appRole = parseAppRole(authUser?.appRole)

  if (!orgContext || !authUser) {
    sendForbidden(response)
    return
  }

  if (appRole !== "ADMIN" && appRole !== "MANAGER") {
    sendForbidden(
      response,
      "Only Admin and Manager can view the mining sites registry"
    )
    return
  }

  const parsedQuery = sitesRegistryQuerySchema.safeParse(request.query)

  if (!parsedQuery.success) {
    sendZodError(response, parsedQuery.error)
    return
  }

  const { search, status, page, pageSize } = parsedQuery.data
  const assignedSiteIds =
    appRole === "MANAGER" ? await userAssignedSiteIds(authUser.id) : []

  if (appRole === "MANAGER" && assignedSiteIds.length === 0) {
    response.json({
      sites: [],
      pagination: { page, pageSize, total: 0, totalPages: 0 },
    })
    return
  }

  const where = buildRegistryWhere({
    organizationId: orgContext.organizationId,
    appRole,
    assignedSiteIds,
    status,
    search,
  })

  const total = await prisma.site.count({ where })
  const totalPages = total === 0 ? 0 : Math.ceil(total / pageSize)

  const sites = await prisma.site.findMany({
    where,
    orderBy: { name: "asc" },
    skip: (page - 1) * pageSize,
    take: pageSize,
    include: {
      _count: { select: { sections: true } },
      sections: { select: { _count: { select: { cells: true } } } },
    },
  })

  response.json({
    sites: sites.map((site) => ({
      ...serializeSite(site),
      sectionCount: site._count.sections,
      cellCount: site.sections.reduce(
        (sum, section) => sum + section._count.cells,
        0
      ),
    })),
    pagination: { page, pageSize, total, totalPages },
  })
})

sitesRouter.get("/", ...requireOrgMember, async (request, response) => {
  const orgContext = getRequestOrgContext(request)
  const authUser = getRequestAuthUser(request)
  const appRole = parseAppRole(authUser?.appRole)

  if (!orgContext || !authUser) {
    sendForbidden(response)
    return
  }

  const includeArchived =
    request.query.includeArchived === "true" && appRole === "ADMIN"

  let siteFilter: {
    organizationId: string
    id?: { in: string[] }
    archivedAt?: null
  } = {
    organizationId: orgContext.organizationId,
  }

  if (!includeArchived) {
    siteFilter.archivedAt = null
  }

  if (appRole === "ARTISAN" || appRole === "MANAGER") {
    const assignedSiteIds = await userAssignedSiteIds(authUser.id)
    siteFilter = {
      organizationId: orgContext.organizationId,
      id: { in: assignedSiteIds },
      ...(includeArchived ? {} : { archivedAt: null }),
    }
  }

  const sites = await prisma.site.findMany({
    where: siteFilter,
    orderBy: { name: "asc" },
  })

  response.json({ sites: sites.map(serializeSite) })
})

sitesRouter.post("/", ...requireOrgMember, async (request, response) => {
  const orgContext = getRequestOrgContext(request)
  const authUser = getRequestAuthUser(request)
  const appRole = parseAppRole(authUser?.appRole)
  const parsed = createSiteSchema.safeParse(request.body)

  if (!orgContext || !authUser) {
    sendForbidden(response)
    return
  }

  if (!parsed.success) {
    sendZodError(response, parsed.error)
    return
  }

  if (!canCreateSite(appRole, Boolean(authUser.canCreateSites))) {
    sendForbidden(response, "Cannot create mining sites")
    return
  }

  const slug = parsed.data.slug?.trim() || slugifySiteName(parsed.data.name)

  try {
    const site = await prisma.$transaction(async (tx) => {
      const createdSite = await tx.site.create({
        data: {
          name: parsed.data.name,
          slug,
          organizationId: orgContext.organizationId,
        },
      })

      await tx.componentTemplate.createMany({
        data: DEFAULT_COMPONENT_TEMPLATE_NAMES.map((name, sortOrder) => ({
          name,
          sortOrder,
          siteId: createdSite.id,
        })),
      })

      await tx.siteNotificationSetting.create({
        data: {
          siteId: createdSite.id,
        },
      })

      return createdSite
    })

    await writeAuditLog({
      organizationId: orgContext.organizationId,
      actorId: authUser.id,
      actorName: resolveActorName(authUser.name, authUser.email),
      action: "SITE_CREATED",
      resourceType: "site",
      resourceId: site.id,
      resourceLabel: site.name,
      details: `Created mining site "${site.name}".`,
      ipAddress: request.ip ?? null,
    })

    response.status(201).json({ site: serializeSite(site) })
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      sendConflict(response, "A site with this slug already exists")
      return
    }

    throw error
  }
})

sitesRouter.get("/:siteId", ...requireOrgMember, async (request, response) => {
  const orgContext = getRequestOrgContext(request)
  const authUser = getRequestAuthUser(request)
  const siteId = readRouteParam(request.params.siteId)

  if (!orgContext || !authUser || !siteId) {
    sendForbidden(response)
    return
  }

  const site = await findOrgSite(orgContext.organizationId, siteId)

  if (!site) {
    sendNotFound(response, "Site not found")
    return
  }

  const canRead = await assertSiteReadable({
    appRole: parseAppRole(authUser.appRole),
    userId: authUser.id,
    siteId,
  })

  if (!canRead) {
    sendForbidden(response, "Not assigned to this site")
    return
  }

  response.json({ site: serializeSite(site) })
})

sitesRouter.patch(
  "/:siteId",
  ...requireOrgMember,
  async (request, response) => {
    const orgContext = getRequestOrgContext(request)
    const authUser = getRequestAuthUser(request)
    const siteId = readRouteParam(request.params.siteId)
    const parsed = updateSiteSchema.safeParse(request.body)
    const appRole = parseAppRole(authUser?.appRole)

    if (!orgContext || !authUser || !siteId) {
      sendForbidden(response)
      return
    }

    if (!parsed.success) {
      sendZodError(response, parsed.error)
      return
    }

    if (!canMutateHierarchy(appRole)) {
      sendForbidden(response)
      return
    }

    const canRead = await assertSiteReadable({
      appRole,
      userId: authUser.id,
      siteId,
    })

    if (!canRead) {
      sendForbidden(response, "Not assigned to this site")
      return
    }

    const site = await findOrgSite(orgContext.organizationId, siteId)

    if (!site) {
      sendNotFound(response, "Site not found")
      return
    }

    const updatedSite = await prisma.site.update({
      where: { id: siteId },
      data: {
        name: parsed.data.name,
        slug: parsed.data.slug,
      },
    })

    await writeAuditLog({
      organizationId: orgContext.organizationId,
      actorId: authUser.id,
      actorName: resolveActorName(authUser.name, authUser.email),
      action: "SITE_UPDATED",
      resourceType: "site",
      resourceId: updatedSite.id,
      resourceLabel: updatedSite.name,
      details: `Updated mining site "${updatedSite.name}".`,
      ipAddress: request.ip ?? null,
    })

    response.json({ site: serializeSite(updatedSite) })
  }
)

sitesRouter.delete(
  "/:siteId",
  ...requireOrgMember,
  async (request, response) => {
    const orgContext = getRequestOrgContext(request)
    const authUser = getRequestAuthUser(request)
    const siteId = readRouteParam(request.params.siteId)

    if (!orgContext || !authUser || !siteId) {
      sendForbidden(response)
      return
    }

    if (!canDeleteSite(parseAppRole(authUser.appRole))) {
      sendForbidden(response, "Only Admin can delete sites")
      return
    }

    const site = await findOrgSite(orgContext.organizationId, siteId)

    if (!site) {
      sendNotFound(response, "Site not found")
      return
    }

    await prisma.site.delete({ where: { id: siteId } })
    response.status(204).send()
  }
)

sitesRouter.post(
  "/:siteId/archive",
  ...requireOrgMember,
  async (request, response) => {
    const orgContext = getRequestOrgContext(request)
    const authUser = getRequestAuthUser(request)
    const siteId = readRouteParam(request.params.siteId)
    const appRole = parseAppRole(authUser?.appRole)

    if (!orgContext || !authUser || !siteId) {
      sendForbidden(response)
      return
    }

    if (!canDeleteSite(appRole)) {
      sendForbidden(response, "Only Admin can archive sites")
      return
    }

    const site = await findOrgSite(orgContext.organizationId, siteId)

    if (!site) {
      sendNotFound(response, "Site not found")
      return
    }

    const updatedSite = await prisma.site.update({
      where: { id: siteId },
      data: { archivedAt: new Date() },
    })

    await writeAuditLog({
      organizationId: orgContext.organizationId,
      actorId: authUser.id,
      actorName: resolveActorName(authUser.name, authUser.email),
      action: "SITE_ARCHIVED",
      resourceType: "site",
      resourceId: updatedSite.id,
      resourceLabel: updatedSite.name,
      details: `Archived mining site "${updatedSite.name}".`,
      ipAddress: request.ip ?? null,
    })

    response.json({ site: serializeSite(updatedSite) })
  }
)

sitesRouter.post(
  "/:siteId/restore",
  ...requireOrgMember,
  async (request, response) => {
    const orgContext = getRequestOrgContext(request)
    const authUser = getRequestAuthUser(request)
    const siteId = readRouteParam(request.params.siteId)
    const appRole = parseAppRole(authUser?.appRole)

    if (!orgContext || !authUser || !siteId) {
      sendForbidden(response)
      return
    }

    if (!canDeleteSite(appRole)) {
      sendForbidden(response, "Only Admin can restore sites")
      return
    }

    const site = await findOrgSite(orgContext.organizationId, siteId)

    if (!site) {
      sendNotFound(response, "Site not found")
      return
    }

    const updatedSite = await prisma.site.update({
      where: { id: siteId },
      data: { archivedAt: null },
    })

    response.json({ site: serializeSite(updatedSite) })
  }
)
