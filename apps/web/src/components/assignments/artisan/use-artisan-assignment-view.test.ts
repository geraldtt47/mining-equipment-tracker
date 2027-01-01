import { renderHook, act } from "@testing-library/react"
import { describe, expect, test } from "vitest"

import { useArtisanAssignmentView } from "./use-artisan-assignment-view"
import type { EnrichedAssignmentWorkItem } from "@/hooks/use-assignment-work-items.ts"

const workItems: EnrichedAssignmentWorkItem[] = [
  {
    assignmentId: "assignment-1",
    userId: "artisan-1",
    siteId: "site-1",
    siteName: "Northam Platinum",
    sectionId: "section-1",
    sectionName: "A SECTION",
    cellId: "cell-1",
    cellNumber: "440FT01-4",
    cellType: "STANDARD",
    imageUrl: null,
    worstScore: 2,
    lastInspectionDate: "2026-08-01T00:00:00.000Z",
    scope: "cell",
    artisanName: "Bongani Khumalo",
    artisanEmail: "bongani.khumalo@mining-demo.example.com",
  },
  {
    assignmentId: "assignment-2",
    userId: "artisan-1",
    siteId: "site-2",
    siteName: "Rustenburg",
    sectionId: "section-2",
    sectionName: "B SECTION",
    cellId: "cell-2",
    cellNumber: "RSTFT01-1",
    cellType: "STANDARD",
    imageUrl: null,
    worstScore: 4,
    lastInspectionDate: "2026-08-20T00:00:00.000Z",
    scope: "cell",
    artisanName: "Bongani Khumalo",
    artisanEmail: "bongani.khumalo@mining-demo.example.com",
  },
]

const sites = [
  {
    id: "site-1",
    name: "Northam Platinum",
    slug: "northam-platinum",
    organizationId: "org-1",
    archivedAt: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "site-2",
    name: "Rustenburg",
    slug: "rustenburg",
    organizationId: "org-1",
    archivedAt: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
]

const sections = [
  {
    id: "section-1",
    name: "A SECTION",
    description: null,
    sortOrder: 0,
    siteId: "site-1",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "section-2",
    name: "B SECTION",
    description: null,
    sortOrder: 0,
    siteId: "site-2",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
]

describe("useArtisanAssignmentView", () => {
  test("filters by site and resets section filter when site changes", () => {
    const { result } = renderHook(() =>
      useArtisanAssignmentView(workItems, sites, sections)
    )

    expect(result.current.filteredWorkItems).toHaveLength(1)
    expect(result.current.filteredWorkItems[0]?.cellNumber).toBe("440FT01-4")

    act(() => {
      result.current.setSectionId("section-1")
    })

    expect(result.current.sectionId).toBe("section-1")

    act(() => {
      result.current.setActiveSiteId("site-2")
    })

    expect(result.current.activeSiteId).toBe("site-2")
    expect(result.current.sectionId).toBeUndefined()
    expect(result.current.search).toBe("")
    expect(result.current.filteredWorkItems[0]?.cellNumber).toBe("RSTFT01-1")
  })
})
