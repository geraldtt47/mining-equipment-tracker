import { describe, expect, test } from "bun:test"

import { formatProgressBar, truncateForTerminal } from "../lib/cli-progress"

describe("formatProgressBar", () => {
  test("renders empty bar at zero progress", () => {
    expect(formatProgressBar(0, 10, 4)).toBe("░░░░")
  })

  test("renders partial bar", () => {
    expect(formatProgressBar(5, 10, 10)).toBe("█████░░░░░")
  })

  test("renders full bar", () => {
    expect(formatProgressBar(10, 10, 6)).toBe("██████")
  })
})

describe("truncateForTerminal", () => {
  test("collapses whitespace", () => {
    expect(truncateForTerminal("hello   world")).toBe("hello world")
  })

  test("truncates long strings", () => {
    const long = "a".repeat(60)
    expect(truncateForTerminal(long, 10)).toBe(`${"a".repeat(9)}…`)
  })
})
