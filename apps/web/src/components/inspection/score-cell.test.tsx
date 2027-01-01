import { render, screen } from "@testing-library/react"
import { describe, expect, test } from "vitest"

import { ScoreCell } from "./score-cell.tsx"
import { getScoreFillColor } from "@repo/domain-inspections/services"

function expectScoreColors(
  score: number | null | undefined,
  label: string | number
) {
  const cell = screen.getByText(label)
  const [red, green, blue] = getScoreFillColor(score)

  expect(cell).toHaveStyle({
    backgroundColor: `rgb(${red}, ${green}, ${blue})`,
    color: "rgb(0, 0, 0)",
  })
}

describe("ScoreCell", () => {
  test.each([
    [1, 1],
    [2, 2],
    [3, 3],
    [4, 4],
    [5, 5],
    [6, 6],
  ] as const)("renders score %d with visible background", (score, label) => {
    render(<ScoreCell score={score} />)

    expectScoreColors(score, label)
  })

  test("renders em dash for missing score with muted inline colors", () => {
    render(<ScoreCell score={null} />)

    const cell = screen.getByText("—")
    expect(cell).toHaveStyle({
      backgroundColor: "rgb(226, 232, 240)",
      color: "rgb(100, 116, 139)",
    })
  })

  test("renders custom children", () => {
    render(<ScoreCell score={2}>2 · Monitor</ScoreCell>)

    expectScoreColors(2, "2 · Monitor")
  })
})
