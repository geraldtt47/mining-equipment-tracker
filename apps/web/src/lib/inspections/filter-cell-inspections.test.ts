import { describe, expect, test } from "vitest"

import { filterCellInspections } from "./filter-cell-inspections.ts"
import type { InspectionRow } from "@/lib/powersync/inspection-repo"

const sampleInspections: InspectionRow[] = [
  {
    id: "insp-1",
    cell_id: "cell-1",
    artisan_id: "artisan-a",
    inspection_date: "2026-08-22T13:10:43.000Z",
    status: "DRAFT",
    organization_id: "org-1",
    created_at: "2026-08-22T13:10:43.000Z",
    updated_at: "2026-08-22T13:10:43.000Z",
  },
  {
    id: "insp-2",
    cell_id: "cell-1",
    artisan_id: "artisan-b",
    inspection_date: "2026-08-21T09:00:00.000Z",
    status: "SUBMITTED",
    organization_id: "org-1",
    created_at: "2026-08-21T09:00:00.000Z",
    updated_at: "2026-08-21T09:00:00.000Z",
  },
]

const resolveArtisanName = (artisanId: string) => {
  if (artisanId === "artisan-a") {
    return "You"
  }
  if (artisanId === "artisan-b") {
    return "Bongani Khumalo"
  }
  return undefined
}

describe("filterCellInspections", () => {
  test("returns all inspections when filters are ALL and search is empty", () => {
    const result = filterCellInspections(
      sampleInspections,
      { searchTerm: "", statusFilter: "ALL", artisanFilter: "ALL" },
      resolveArtisanName
    )

    expect(result).toHaveLength(2)
  })

  test("filters by status", () => {
    const result = filterCellInspections(
      sampleInspections,
      { searchTerm: "", statusFilter: "SUBMITTED", artisanFilter: "ALL" },
      resolveArtisanName
    )

    expect(result).toHaveLength(1)
    expect(result[0]?.id).toBe("insp-2")
  })

  test("filters by artisan", () => {
    const result = filterCellInspections(
      sampleInspections,
      { searchTerm: "", statusFilter: "ALL", artisanFilter: "artisan-a" },
      resolveArtisanName
    )

    expect(result).toHaveLength(1)
    expect(result[0]?.id).toBe("insp-1")
  })

  test("matches search by artisan name", () => {
    const result = filterCellInspections(
      sampleInspections,
      { searchTerm: "bongani", statusFilter: "ALL", artisanFilter: "ALL" },
      resolveArtisanName
    )

    expect(result).toHaveLength(1)
    expect(result[0]?.id).toBe("insp-2")
  })

  test("matches search by status text", () => {
    const result = filterCellInspections(
      sampleInspections,
      { searchTerm: "draft", statusFilter: "ALL", artisanFilter: "ALL" },
      resolveArtisanName
    )

    expect(result).toHaveLength(1)
    expect(result[0]?.id).toBe("insp-1")
  })

  test("applies combined filters with AND logic", () => {
    const result = filterCellInspections(
      sampleInspections,
      { searchTerm: "bongani", statusFilter: "SUBMITTED", artisanFilter: "artisan-b" },
      resolveArtisanName
    )

    expect(result).toHaveLength(1)
    expect(result[0]?.id).toBe("insp-2")
  })
})
