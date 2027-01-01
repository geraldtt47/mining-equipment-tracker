import type { PowerSyncDatabase } from "@powersync/web"
import type { AssignmentDto } from "@repo/domain-assignments/schemas"
import type {
  ComponentTemplateDto,
  FlotationCellDto,
  SectionDto,
  SiteDto,
} from "@repo/domain-hierarchy/schemas"

export type SiteRow = {
  id: string
  name: string
  slug: string
  organization_id: string
  archived_at: string | null
  created_at: string
  updated_at: string
}

export type SectionRow = {
  id: string
  site_id: string
  name: string
  description: string | null
  sort_order: number
  organization_id: string
  created_at: string
  updated_at: string
}

export type FlotationCellRow = {
  id: string
  cell_number: string
  cell_type: string
  description: string | null
  image_url: string | null
  section_id: string
  created_at: string
  updated_at: string
}

export type ComponentTemplateRow = {
  id: string
  name: string
  sort_order: number
  site_id: string
  created_at: string
  updated_at: string
}

export type UserSiteAssignmentRow = {
  id: string
  user_id: string
  site_id: string
  section_id: string | null
  cell_id: string | null
  scope_key: string
  created_at: string
  updated_at: string
}

function mapSiteRow(row: SiteRow): SiteDto {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    organizationId: row.organization_id,
    archivedAt: row.archived_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function mapSectionRow(row: SectionRow): SectionDto {
  return {
    id: row.id,
    siteId: row.site_id,
    name: row.name,
    description: row.description,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function mapCellRow(row: FlotationCellRow): FlotationCellDto {
  return {
    id: row.id,
    sectionId: row.section_id,
    cellNumber: row.cell_number,
    cellType: row.cell_type as FlotationCellDto["cellType"],
    description: row.description,
    imageUrl: row.image_url,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function mapComponentRow(row: ComponentTemplateRow): ComponentTemplateDto {
  return {
    id: row.id,
    siteId: row.site_id,
    name: row.name,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function mapAssignmentRow(row: UserSiteAssignmentRow): AssignmentDto {
  return {
    id: row.id,
    scopeKey: row.scope_key,
    userId: row.user_id,
    siteId: row.site_id,
    sectionId: row.section_id,
    cellId: row.cell_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export async function listSites(
  database: PowerSyncDatabase
): Promise<SiteDto[]> {
  const rows = (await database.getAll(
    `SELECT * FROM sites WHERE archived_at IS NULL ORDER BY name ASC`
  )) as SiteRow[]

  return rows.map(mapSiteRow)
}

export async function listSectionsForSite(
  database: PowerSyncDatabase,
  siteId: string
): Promise<SectionDto[]> {
  const rows = (await database.getAll(
    `SELECT * FROM sections WHERE site_id = ? ORDER BY sort_order ASC, name ASC`,
    [siteId]
  )) as SectionRow[]

  return rows.map(mapSectionRow)
}

export async function listSections(
  database: PowerSyncDatabase
): Promise<SectionDto[]> {
  const rows = (await database.getAll(
    `SELECT * FROM sections ORDER BY sort_order ASC, name ASC`
  )) as SectionRow[]

  return rows.map(mapSectionRow)
}

export async function listCellsForSite(
  database: PowerSyncDatabase,
  siteId: string
): Promise<FlotationCellDto[]> {
  const rows = (await database.getAll(
    `SELECT flotation_cells.*
     FROM flotation_cells
     JOIN sections ON sections.id = flotation_cells.section_id
     WHERE sections.site_id = ?
     ORDER BY flotation_cells.cell_number ASC`,
    [siteId]
  )) as FlotationCellRow[]

  return rows.map(mapCellRow)
}

export async function listCells(
  database: PowerSyncDatabase
): Promise<FlotationCellDto[]> {
  const rows = (await database.getAll(
    `SELECT * FROM flotation_cells ORDER BY cell_number ASC`
  )) as FlotationCellRow[]

  return rows.map(mapCellRow)
}

export async function getCellById(
  database: PowerSyncDatabase,
  cellId: string
): Promise<FlotationCellDto | null> {
  const row = (await database.getOptional(
    `SELECT * FROM flotation_cells WHERE id = ?`,
    [cellId]
  )) as FlotationCellRow | null

  return row ? mapCellRow(row) : null
}

export async function listComponentTemplatesForSite(
  database: PowerSyncDatabase,
  siteId: string
): Promise<ComponentTemplateDto[]> {
  const rows = (await database.getAll(
    `SELECT * FROM component_templates WHERE site_id = ? ORDER BY sort_order ASC, name ASC`,
    [siteId]
  )) as ComponentTemplateRow[]

  return rows.map(mapComponentRow)
}

export async function listAssignmentsForUser(
  database: PowerSyncDatabase,
  userId: string
): Promise<AssignmentDto[]> {
  const rows = (await database.getAll(
    `SELECT * FROM user_site_assignments WHERE user_id = ? ORDER BY created_at DESC`,
    [userId]
  )) as UserSiteAssignmentRow[]

  return rows.map(mapAssignmentRow)
}

export async function getSectionById(
  database: PowerSyncDatabase,
  sectionId: string
): Promise<SectionDto | null> {
  const row = (await database.getOptional(
    `SELECT * FROM sections WHERE id = ?`,
    [sectionId]
  )) as SectionRow | null

  return row ? mapSectionRow(row) : null
}

export async function getSiteById(
  database: PowerSyncDatabase,
  siteId: string
): Promise<SiteDto | null> {
  const row = (await database.getOptional(`SELECT * FROM sites WHERE id = ?`, [
    siteId,
  ])) as SiteRow | null

  return row ? mapSiteRow(row) : null
}

async function readSectionOrganizationId(
  database: PowerSyncDatabase,
  sectionId: string
): Promise<string | null> {
  const sectionRow = (await database.getOptional(
    `SELECT organization_id FROM sections WHERE id = ?`,
    [sectionId]
  )) as { organization_id?: string } | null

  const organizationId = sectionRow?.organization_id?.trim()
  return organizationId && organizationId.length > 0 ? organizationId : null
}

/** Resolve org id when the site row has not replicated yet but cell/section data has. */
export async function resolveOrganizationIdForSiteContext(
  database: PowerSyncDatabase,
  input: { siteId?: string; cellId?: string; sectionId?: string }
): Promise<string | null> {
  if (input.siteId) {
    const site = await getSiteById(database, input.siteId)
    if (site?.organizationId) {
      return site.organizationId
    }
  }

  const sectionId =
    input.sectionId ??
    (input.cellId
      ? (await getCellById(database, input.cellId))?.sectionId
      : undefined)

  if (!sectionId) {
    return null
  }

  return readSectionOrganizationId(database, sectionId)
}
