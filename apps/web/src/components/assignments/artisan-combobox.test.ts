import { describe, expect, test } from "vitest"

import {
  formatArtisanLabel,
  formatArtisanTriggerLabel,
} from "@/components/assignments/artisan-combobox-utils.ts"
import { filterUnassignedCells } from "@/hooks/use-assignment-work-items.ts"

const sampleArtisan = {
  id: "artisan-1",
  name: "Ayanda Cele",
  email: "ayanda.cele@mining-demo.example.com",
  appRole: "ARTISAN" as const,
  canCreateSites: false,
  archivedAt: null,
  accessRevoked: false,
}

describe("formatArtisanTriggerLabel", () => {
  test("shows artisan name and email for the closed trigger", () => {
    expect(formatArtisanTriggerLabel(sampleArtisan)).toBe(
      "Ayanda Cele (ayanda.cele@mining-demo.example.com)"
    )
  })
})

describe("formatArtisanLabel", () => {
  test("includes artisan name and email for list items", () => {
    expect(formatArtisanLabel(sampleArtisan)).toBe(
      "Ayanda Cele (ayanda.cele@mining-demo.example.com)"
    )
  })
})

describe("filterUnassignedCells", () => {
  const unassignedCells = [
    {
      cell: {
        id: "cell-1",
        cellNumber: "440FT01-4",
        cellType: "STANDARD",
        imageUrl: null,
        sectionId: "section-1",
      },
      sectionName: "A SECTION",
      siteId: "site-1",
      siteName: "Northam Platinum",
      sectionId: "section-1",
    },
    {
      cell: {
        id: "cell-2",
        cellNumber: "440FT02-1",
        cellType: "STANDARD",
        imageUrl: null,
        sectionId: "section-2",
      },
      sectionName: "B SECTION",
      siteId: "site-2",
      siteName: "Anglo Platinum",
      sectionId: "section-2",
    },
  ]

  test("filters by site and search term", () => {
    const filtered = filterUnassignedCells(unassignedCells, {
      siteId: "site-1",
      search: "440ft01",
    })

    expect(filtered).toHaveLength(1)
    expect(filtered[0]?.cell.cellNumber).toBe("440FT01-4")
  })
})
