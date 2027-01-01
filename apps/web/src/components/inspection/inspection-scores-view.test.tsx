import { describe, expect, test, vi } from "vitest"
import { render, screen } from "@testing-library/react"

import { InspectionScoresView } from "./inspection-scores-view.tsx"

vi.mock("@/components/inspection/inspection-score-grid.tsx", () => ({
  InspectionScoreGrid: () => <div>Score grid</div>,
}))

vi.mock("@/components/analytics/score-legend.tsx", () => ({
  ScoreLegend: () => <div>Legend</div>,
}))

vi.mock("@/components/inspection/inspection-component-evidence-card.tsx", () => ({
  InspectionComponentEvidenceCard: ({
    componentName,
    damageNotes,
  }: {
    componentName: string
    damageNotes: string | null
  }) => (
    <div>
      <p>{componentName}</p>
      <p>{damageNotes}</p>
    </div>
  ),
}))

describe("InspectionScoresView", () => {
  test("renders inspection metadata and component evidence", () => {
    render(
      <InspectionScoresView
        artisanName="Sipho Mahlangu"
        cellNumber="438FT03"
        components={[
          {
            id: "rotor",
            name: "Rotor",
            siteId: "site-1",
            sortOrder: 1,
            createdAt: "2026-01-01T00:00:00.000Z",
            updatedAt: "2026-01-01T00:00:00.000Z",
          },
        ]}
        imageUrls={{}}
        inspectionDate="2026-08-22T12:00:00.000Z"
        isExporting={false}
        isLoadingImage={false}
        items={[
          {
            id: "item-1",
            inspection_id: "insp-1",
            component_id: "rotor",
            score: 2,
            damage_notes: "Impeller wear visible",
          },
        ]}
        onExportPdf={vi.fn()}
        onLoadPhotos={vi.fn()}
        photos={[]}
        sectionName="Flotation Bank A"
        siteName="North Plant"
        status="SUBMITTED"
      />
    )

    expect(screen.getByText("438FT03")).toBeInTheDocument()
    expect(screen.getByText("SUBMITTED")).toBeInTheDocument()
    expect(screen.getByText(/Sipho Mahlangu/)).toBeInTheDocument()
    expect(screen.getByText("Rotor")).toBeInTheDocument()
    expect(screen.getByText("Impeller wear visible")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Export PDF" })).toBeInTheDocument()
  })
})
