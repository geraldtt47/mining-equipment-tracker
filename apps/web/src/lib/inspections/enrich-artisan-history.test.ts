import { describe, expect, test } from "vitest"

import {
  buildEnrichedArtisanHistoryRow,
  computeWorstScoreForInspection,
  countArtisanHistoryByStatus,
  filterArtisanHistoryRows,
} from "./enrich-artisan-history.ts"
import type { InspectionRow } from "@/lib/powersync/inspection-repo"

const draftInspection: InspectionRow = {
  id: "insp-draft",
  cell_id: "cell-1",
  artisan_id: "artisan-a",
  inspection_date: "2026-08-22T13:10:43.000Z",
  status: "DRAFT",
  organization_id: "org-1",
  created_at: "2026-08-22T13:10:43.000Z",
  updated_at: "2026-08-22T13:10:43.000Z",
}

const submittedInspection: InspectionRow = {
  id: "insp-submitted",
  cell_id: "cell-2",
  artisan_id: "artisan-a",
  inspection_date: "2026-08-21T09:00:00.000Z",
  status: "SUBMITTED",
  organization_id: "org-1",
  created_at: "2026-08-21T09:00:00.000Z",
  updated_at: "2026-08-21T09:00:00.000Z",
}

describe("computeWorstScoreForInspection", () => {
  test("returns null for draft inspections", () => {
    expect(
      computeWorstScoreForInspection(draftInspection, [{ id: "item-1", inspection_id: "insp-draft", component_id: "comp-1", score: 1, damage_notes: null }])
    ).toBeNull()
  })

  test("returns worst damaging score for submitted inspections", () => {
    expect(
      computeWorstScoreForInspection(submittedInspection, [
        { id: "item-1", inspection_id: "insp-submitted", component_id: "comp-1", score: 4, damage_notes: null },
        { id: "item-2", inspection_id: "insp-submitted", component_id: "comp-2", score: 2, damage_notes: "wear" },
      ])
    ).toBe(2)
  })
})

describe("buildEnrichedArtisanHistoryRow", () => {
  test("falls back to cell id when cell metadata is missing", () => {
    const row = buildEnrichedArtisanHistoryRow({
      inspection: draftInspection,
      worstScore: null,
    })

    expect(row.cellNumber).toBe("cell-1")
    expect(row.siteName).toBe("—")
    expect(row.sectionName).toBe("—")
  })

  test("uses resolved hierarchy labels when available", () => {
    const row = buildEnrichedArtisanHistoryRow({
      inspection: submittedInspection,
      cell: {
        id: "cell-2",
        cellNumber: "440FT01-1",
        cellType: "STANDARD",
        description: null,
        imageUrl: null,
        sectionId: "section-a",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
      section: {
        id: "section-a",
        name: "Flotation Bank A",
        description: null,
        sortOrder: 0,
        siteId: "site-1",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
      site: {
        id: "site-1",
        name: "North Plant",
        slug: "north-plant",
        organizationId: "org-1",
        archivedAt: null,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
      worstScore: 2,
    })

    expect(row.cellNumber).toBe("440FT01-1")
    expect(row.siteName).toBe("North Plant")
    expect(row.sectionName).toBe("Flotation Bank A")
    expect(row.siteId).toBe("site-1")
  })
})

describe("filterArtisanHistoryRows", () => {
  const rows = [
    buildEnrichedArtisanHistoryRow({ inspection: draftInspection, worstScore: null }),
    buildEnrichedArtisanHistoryRow({
      inspection: submittedInspection,
      cell: {
        id: "cell-2",
        cellNumber: "440FT01-1",
        cellType: "STANDARD",
        description: null,
        imageUrl: null,
        sectionId: "section-a",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
      section: {
        id: "section-a",
        name: "Flotation Bank A",
        description: null,
        sortOrder: 0,
        siteId: "site-1",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
      site: {
        id: "site-1",
        name: "North Plant",
        slug: "north-plant",
        organizationId: "org-1",
        archivedAt: null,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
      worstScore: 2,
    }),
  ]

  test("filters by status", () => {
    const result = filterArtisanHistoryRows(rows, {
      searchTerm: "",
      statusFilter: "SUBMITTED",
    })

    expect(result).toHaveLength(1)
    expect(result[0]?.inspection.id).toBe("insp-submitted")
  })

  test("matches search by cell number", () => {
    const result = filterArtisanHistoryRows(rows, {
      searchTerm: "440ft01",
      statusFilter: "ALL",
    })

    expect(result).toHaveLength(1)
    expect(result[0]?.inspection.id).toBe("insp-submitted")
  })
})

describe("countArtisanHistoryByStatus", () => {
  test("counts draft and submitted rows", () => {
    const rows = [
      buildEnrichedArtisanHistoryRow({ inspection: draftInspection, worstScore: null }),
      buildEnrichedArtisanHistoryRow({ inspection: submittedInspection, worstScore: 2 }),
    ]

    expect(countArtisanHistoryByStatus(rows)).toEqual({
      draftCount: 1,
      submittedCount: 1,
    })
  })
})
