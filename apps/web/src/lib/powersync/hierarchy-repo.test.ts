import { describe, expect, test } from "vitest"

import type { PowerSyncDatabase } from "@powersync/web"

import {
  listSites,
  listSectionsForSite,
  resolveOrganizationIdForSiteContext,
} from "./hierarchy-repo"

function createMockDatabase(rows: {
  cells?: Array<{
    id: string
    cell_number: string
    cell_type: string
    description: string | null
    image_url: string | null
    section_id: string
    created_at: string
    updated_at: string
  }>
  sites: Array<{
    id: string
    name: string
    slug: string
    organization_id: string
    archived_at: string | null
    created_at: string
    updated_at: string
  }>
  sections: Array<{
    id: string
    site_id: string
    name: string
    description: string | null
    sort_order: number
    organization_id: string
    created_at: string
    updated_at: string
  }>
}): PowerSyncDatabase {
  return {
    getAll: async (query: string, params: string[] = []) => {
      if (query.includes("FROM sites")) {
        return rows.sites
      }

      if (query.includes("FROM sections") && params.length > 0) {
        return rows.sections.filter((section) => section.site_id === params[0])
      }

      return []
    },
    getOptional: async (query: string, params: string[] = []) => {
      if (query.includes("FROM sites WHERE")) {
        return rows.sites.find((site) => site.id === params[0]) ?? null
      }

      if (query.includes("FROM sections WHERE")) {
        if (query.includes("organization_id")) {
          const section = rows.sections.find((row) => row.id === params[0])
          return section ? { organization_id: section.organization_id } : null
        }

        return rows.sections.find((section) => section.id === params[0]) ?? null
      }

      if (query.includes("FROM flotation_cells WHERE")) {
        return rows.cells?.find((cell) => cell.id === params[0]) ?? null
      }

      return null
    },
  } as unknown as PowerSyncDatabase
}

describe("hierarchy-repo", () => {
  test("lists sites and sections for a site", async () => {
    const database = createMockDatabase({
      sites: [
        {
          id: "site-1",
          name: "North Plant",
          slug: "north-plant",
          organization_id: "org-1",
          archived_at: null,
          created_at: "2026-01-01T00:00:00.000Z",
          updated_at: "2026-01-01T00:00:00.000Z",
        },
      ],
      sections: [
        {
          id: "section-1",
          site_id: "site-1",
          name: "Flotation",
          description: null,
          sort_order: 0,
          organization_id: "org-1",
          created_at: "2026-01-01T00:00:00.000Z",
          updated_at: "2026-01-01T00:00:00.000Z",
        },
      ],
    })

    const sites = await listSites(database)
    const sections = await listSectionsForSite(database, "site-1")

    expect(sites).toHaveLength(1)
    expect(sites[0]?.name).toBe("North Plant")
    expect(sections).toHaveLength(1)
    expect(sections[0]?.name).toBe("Flotation")
  })

  test("resolves organization id from section when site row is missing", async () => {
    const database = createMockDatabase({
      sites: [],
      sections: [
        {
          id: "section-1",
          site_id: "site-1",
          name: "Flotation",
          description: null,
          sort_order: 0,
          organization_id: "org-from-section",
          created_at: "2026-01-01T00:00:00.000Z",
          updated_at: "2026-01-01T00:00:00.000Z",
        },
      ],
      cells: [
        {
          id: "cell-1",
          cell_number: "440FT01-1",
          cell_type: "STANDARD",
          description: null,
          image_url: null,
          section_id: "section-1",
          created_at: "2026-01-01T00:00:00.000Z",
          updated_at: "2026-01-01T00:00:00.000Z",
        },
      ],
    })

    const organizationId = await resolveOrganizationIdForSiteContext(database, {
      siteId: "site-1",
      cellId: "cell-1",
    })

    expect(organizationId).toBe("org-from-section")
  })

  test("resolves organization id from section id without a local cell row", async () => {
    const database = createMockDatabase({
      sites: [],
      sections: [
        {
          id: "section-1",
          site_id: "site-1",
          name: "Flotation",
          description: null,
          sort_order: 0,
          organization_id: "org-from-section-id",
          created_at: "2026-01-01T00:00:00.000Z",
          updated_at: "2026-01-01T00:00:00.000Z",
        },
      ],
    })

    const organizationId = await resolveOrganizationIdForSiteContext(database, {
      sectionId: "section-1",
    })

    expect(organizationId).toBe("org-from-section-id")
  })
})
