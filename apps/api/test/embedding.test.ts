import { describe, expect, test } from "bun:test"

import { formatVectorLiteral } from "../src/lib/embedding"

describe("formatVectorLiteral", () => {
  test("formats pgvector literal", () => {
    expect(formatVectorLiteral([0.1, 0.2, 0.3])).toBe("[0.1,0.2,0.3]")
  })
})
