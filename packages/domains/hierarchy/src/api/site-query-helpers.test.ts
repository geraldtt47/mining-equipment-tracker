import { describe, expect, test } from "vitest"

import { HeadlessApiError } from "@repo/shared/http"

import {
  isSiteNotFoundError,
  siteHierarchyQueryOptions,
} from "./site-query-helpers"

describe("isSiteNotFoundError", () => {
  test("matches HeadlessApiError 404", () => {
    expect(
      isSiteNotFoundError(
        new HeadlessApiError(404, "NotFound", "Site not found")
      )
    ).toBe(true)
  })

  test("rejects other errors", () => {
    expect(isSiteNotFoundError(new Error("fail"))).toBe(false)
  })
})

describe("siteHierarchyQueryOptions", () => {
  test("does not retry after 404", () => {
    const notFound = new HeadlessApiError(404, "NotFound", "Site not found")

    expect(siteHierarchyQueryOptions.retry(0, notFound)).toBe(false)
    expect(siteHierarchyQueryOptions.retry(2, notFound)).toBe(false)
  })
})
