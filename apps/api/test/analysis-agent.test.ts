import { describe, expect, test } from "bun:test"
import { standardSchemaToJSONSchema } from "@mastra/core/schema"

import {
  createSqlAggregatesTool,
  sqlAggregatesInputSchema,
} from "../src/mastra/tools/sql-aggregates"
import {
  createVectorRagTool,
  vectorRagInputSchema,
} from "../src/mastra/tools/vector-rag"

describe("analysis agent tools", () => {
  test("sqlAggregates schema includes additionalProperties false", () => {
    const tool = createSqlAggregatesTool({ organizationId: "org-1" })
    const schema = standardSchemaToJSONSchema(tool.inputSchema ?? sqlAggregatesInputSchema) as {
      additionalProperties?: boolean
      properties?: Record<string, unknown>
      required?: string[]
    }

    expect(schema.additionalProperties).toBe(false)
    expect(schema.properties?.metric).toBeDefined()
    expect(schema.required).toContain("metric")
    expect(schema.properties?.siteName).toBeDefined()
    expect(schema.properties?.cellNumber).toBeDefined()
  })

  test("vectorRag schema includes additionalProperties false", () => {
    const tool = createVectorRagTool({ organizationId: "org-1" })
    const schema = standardSchemaToJSONSchema(tool.inputSchema ?? vectorRagInputSchema) as {
      additionalProperties?: boolean
      properties?: Record<string, unknown>
      required?: string[]
    }

    expect(schema.additionalProperties).toBe(false)
    expect(schema.properties?.query).toBeDefined()
    expect(schema.required).toContain("query")
  })
})
